variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-southeast-1"
}

variable "project_name" {
  description = "Project name prefix"
  type        = string
  default     = "ecommerce-backend"
}

variable "github_repository" {
  description = "GitHub repository in owner/name format"
  type        = string
}
