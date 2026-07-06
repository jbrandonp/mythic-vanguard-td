# Project Apothica — AWS Auto-Scaling Terraform Config
# Production infrastructure: ECS Fargate for backend, RDS for PostgreSQL,
# ElastiCache for Redis, CloudWatch for monitoring.
# Target: 10x soft-launch traffic at global launch.

terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "environment" {
  type    = string
  default = "production"
}

# ===== ECS Cluster =====

resource "aws_ecs_cluster" "apothica" {
  name = "apothica-${var.environment}"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# ===== ECS Service (Backend) =====

resource "aws_ecs_task_definition" "apothica_backend" {
  family                   = "apothica-backend"
  requires_compatibilities = ["FARGATE"]
  network_mode            = "awsvpc"
  cpu                     = "1024"
  memory                  = "2048"
  execution_role_arn      = aws_iam_role.ecs_execution.arn
  task_role_arn           = aws_iam_role.ecs_task.arn

  container_definitions = jsonencode([
    {
      name  = "backend"
      image = "${aws_ecr_repository.apothica.repository_url}:latest"
      portMappings = [
        { containerPort = 8000, protocol = "tcp" }
      ]
      environment = [
        { name = "DATABASE_URL", value = "postgresql+asyncpg://${var.db_user}:${var.db_password}@${aws_rds_cluster.apothica.endpoint}/apothica_db" },
        { name = "REDIS_URL", value = "redis://${aws_elasticache_cluster.apothica.cache_nodes[0].address}:6379/0" },
        { name = "ENVIRONMENT", value = var.environment },
        { name = "AWS_REGION", value = var.aws_region }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.apothica.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "backend"
        }
      }
    }
  ])
}

resource "aws_ecs_service" "apothica_backend" {
  name            = "apothica-backend"
  cluster         = aws_ecs_cluster.apothica.id
  task_definition = aws_ecs_task_definition.apothica_backend.arn
  desired_count   = 4  # 4 workers minimum, scales with traffic
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.apothica.arn
    container_name   = "backend"
    container_port   = 8000
  }
}

# ===== Auto-Scaling Policy =====
# Scale out if CPU hits 65%, scale in slowly (5 min cooldown) to prevent flapping

resource "aws_appautoscaling_target" "apothica" {
  max_capacity       = 20  # Max 20 workers during launch spike
  min_capacity       = 4
  resource_id        = "service/${aws_ecs_cluster.apothica.name}/${aws_ecs_service.apothica_backend.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "apothica_scale_out" {
  name               = "apothica-scale-out"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.apothica.resource_id
  scalable_dimension = aws_appautoscaling_target.apothica.scalable_dimension
  service_namespace  = aws_appautoscaling_target.apothica.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 65.0
    scale_out_cooldown = 60
    scale_in_cooldown  = 300
  }
}

# ===== RDS PostgreSQL (Multi-AZ for production) =====

resource "aws_rds_cluster" "apothica" {
  cluster_identifier      = "apothica-${var.environment}"
  engine                  = "aurora-postgresql"
  engine_version          = "15.4"
  database_name           = "apothica_db"
  master_username         = var.db_user
  master_password         = var.db_password
  backup_retention_period = 14
  preferred_backup_window = "03:00-05:00"
  preferred_maintenance_window = "sun:05:00-sun:07:00"
  storage_encrypted       = true
  deletion_protection     = var.environment == "production"
}

resource "aws_rds_cluster_instance" "apothica" {
  count              = 2  # Multi-AZ
  identifier         = "apothica-${var.environment}-${count.index}"
  cluster_identifier = aws_rds_cluster.apothica.id
  instance_class     = "db.r6g.large"
  engine             = aws_rds_cluster.apothica.engine
  engine_version     = aws_rds_cluster.apothica.engine_version
}

# ===== ElastiCache Redis =====

resource "aws_elasticache_cluster" "apothica" {
  cluster_id           = "apothica-${var.environment}"
  engine               = "redis"
  engine_version       = "7.0"
  node_type            = "cache.r6g.large"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  subnet_group_name    = aws_elasticache_subnet_group.apothica.name
  security_group_ids   = [aws_security_group.redis.id]
}

# ===== Secrets Manager for JWT secret =====

resource "aws_secretsmanager_secret" "jwt" {
  name        = "apothica/jwt_secret"
  description = "JWT signing secret for Project Apothica backend"
}

resource "aws_secretsmanager_secret_version" "jwt" {
  secret_id     = aws_secretsmanager_secret.jwt.id
  secret_string = random_password.jwt.result
}

resource "random_password" "jwt" {
  length  = 64
  special = true
}

# ===== CloudWatch Alarms =====

resource "aws_cloudwatch_metric_alarm" "high_cpu" {
  alarm_name          = "apothica-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = "60"
  statistic           = "Average"
  threshold           = "85"
  alarm_description   = "Backend CPU > 85% for 2 minutes"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "high_5xx" {
  alarm_name          = "apothica-high-5xx"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "1"
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = "60"
  statistic           = "Sum"
  threshold           = "10"
  alarm_description   = "Backend returning >10 5xx errors per minute"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

# ===== Variables not shown =====
# (db_user, db_password, subnets, security groups, IAM roles, etc. — standard AWS config)

output "backend_url" {
  value = aws_lb.apothica.dns_name
}

output "rds_endpoint" {
  value = aws_rds_cluster.apothica.endpoint
}

output "redis_endpoint" {
  value = aws_elasticache_cluster.apothica.cache_nodes[0].address
}
