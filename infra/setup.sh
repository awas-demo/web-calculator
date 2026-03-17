#!/bin/bash

# AWS Infrastructure Setup for Web Calculator
# This script creates all necessary AWS resources for ECS Fargate deployment

set -e

# Configuration
AWS_REGION="us-east-1"
PROJECT_NAME="web-calculator"
ECR_REPOSITORY="web-calculator-110"
VPC_CIDR="10.0.0.0/16"
PUBLIC_SUBNET_1_CIDR="10.0.1.0/24"
PUBLIC_SUBNET_2_CIDR="10.0.2.0/24"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if AWS CLI is configured
check_aws_cli() {
    log_info "Checking AWS CLI configuration..."
    if ! aws sts get-caller-identity > /dev/null 2>&1; then
        log_error "AWS CLI is not configured. Please run 'aws configure' first."
        exit 1
    fi
    log_info "AWS CLI configured successfully"
}

# Create ECR repository
create_ecr_repository() {
    log_info "Creating ECR repository: $ECR_REPOSITORY..."
    
    if aws ecr describe-repositories --repository-names $ECR_REPOSITORY --region $AWS_REGION > /dev/null 2>&1; then
        log_warn "ECR repository $ECR_REPOSITORY already exists"
    else
        aws ecr create-repository \
            --repository-name $ECR_REPOSITORY \
            --region $AWS_REGION \
            --image-scanning-configuration scanOnPush=true
        
        # Set lifecycle policy to keep only last 10 images
        aws ecr put-lifecycle-policy \
            --repository-name $ECR_REPOSITORY \
            --region $AWS_REGION \
            --lifecycle-policy-text '{
                "rules": [
                    {
                        "rulePriority": 1,
                        "description": "Keep last 10 images",
                        "selection": {
                            "tagStatus": "any",
                            "countType": "imageCountMoreThan",
                            "countNumber": 10
                        },
                        "action": {
                            "type": "expire"
                        }
                    }
                ]
            }'
        
        log_info "ECR repository created successfully"
    fi
}

# Create VPC and networking
create_vpc() {
    log_info "Creating VPC and networking components..."
    
    # Create VPC
    VPC_ID=$(aws ec2 create-vpc \
        --cidr-block $VPC_CIDR \
        --region $AWS_REGION \
        --query 'Vpc.VpcId' \
        --output text)
    
    aws ec2 create-tags \
        --resources $VPC_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-vpc \
        --region $AWS_REGION
    
    log_info "Created VPC: $VPC_ID"
    
    # Create Internet Gateway
    IGW_ID=$(aws ec2 create-internet-gateway \
        --region $AWS_REGION \
        --query 'InternetGateway.InternetGatewayId' \
        --output text)
    
    aws ec2 attach-internet-gateway \
        --internet-gateway-id $IGW_ID \
        --vpc-id $VPC_ID \
        --region $AWS_REGION
    
    aws ec2 create-tags \
        --resources $IGW_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-igw \
        --region $AWS_REGION
    
    log_info "Created Internet Gateway: $IGW_ID"
    
    # Get Availability Zones
    AZ1=$(aws ec2 describe-availability-zones \
        --region $AWS_REGION \
        --query 'AvailabilityZones[0].ZoneName' \
        --output text)
    AZ2=$(aws ec2 describe-availability-zones \
        --region $AWS_REGION \
        --query 'AvailabilityZones[1].ZoneName' \
        --output text)
    
    # Create Public Subnets
    SUBNET_1_ID=$(aws ec2 create-subnet \
        --vpc-id $VPC_ID \
        --cidr-block $PUBLIC_SUBNET_1_CIDR \
        --availability-zone $AZ1 \
        --region $AWS_REGION \
        --query 'Subnet.SubnetId' \
        --output text)
    
    SUBNET_2_ID=$(aws ec2 create-subnet \
        --vpc-id $VPC_ID \
        --cidr-block $PUBLIC_SUBNET_2_CIDR \
        --availability-zone $AZ2 \
        --region $AWS_REGION \
        --query 'Subnet.SubnetId' \
        --output text)
    
    # Enable auto-assign public IP
    aws ec2 modify-subnet-attribute \
        --subnet-id $SUBNET_1_ID \
        --map-public-ip-on-launch \
        --region $AWS_REGION
    
    aws ec2 modify-subnet-attribute \
        --subnet-id $SUBNET_2_ID \
        --map-public-ip-on-launch \
        --region $AWS_REGION
    
    # Tag subnets
    aws ec2 create-tags \
        --resources $SUBNET_1_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-public-subnet-1 \
        --region $AWS_REGION
    
    aws ec2 create-tags \
        --resources $SUBNET_2_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-public-subnet-2 \
        --region $AWS_REGION
    
    log_info "Created subnets: $SUBNET_1_ID, $SUBNET_2_ID"
    
    # Create Route Table
    ROUTE_TABLE_ID=$(aws ec2 create-route-table \
        --vpc-id $VPC_ID \
        --region $AWS_REGION \
        --query 'RouteTable.RouteTableId' \
        --output text)
    
    # Add route to Internet Gateway
    aws ec2 create-route \
        --route-table-id $ROUTE_TABLE_ID \
        --destination-cidr-block 0.0.0.0/0 \
        --gateway-id $IGW_ID \
        --region $AWS_REGION
    
    # Associate subnets with route table
    aws ec2 associate-route-table \
        --subnet-id $SUBNET_1_ID \
        --route-table-id $ROUTE_TABLE_ID \
        --region $AWS_REGION
    
    aws ec2 associate-route-table \
        --subnet-id $SUBNET_2_ID \
        --route-table-id $ROUTE_TABLE_ID \
        --region $AWS_REGION
    
    aws ec2 create-tags \
        --resources $ROUTE_TABLE_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-public-rt \
        --region $AWS_REGION
    
    log_info "Created route table and associations"
    
    # Store values for later use
    echo "export VPC_ID=$VPC_ID" > /tmp/vpc_info.sh
    echo "export SUBNET_1_ID=$SUBNET_1_ID" >> /tmp/vpc_info.sh
    echo "export SUBNET_2_ID=$SUBNET_2_ID" >> /tmp/vpc_info.sh
}

# Create Security Groups
create_security_groups() {
    log_info "Creating security groups..."
    
    # Load VPC info
    source /tmp/vpc_info.sh
    
    # ALB Security Group
    ALB_SG_ID=$(aws ec2 create-security-group \
        --group-name ${PROJECT_NAME}-alb-sg \
        --description "Security group for Web Calculator ALB" \
        --vpc-id $VPC_ID \
        --region $AWS_REGION \
        --query 'GroupId' \
        --output text)
    
    # Allow HTTP traffic to ALB
    aws ec2 authorize-security-group-ingress \
        --group-id $ALB_SG_ID \
        --protocol tcp \
        --port 80 \
        --cidr 0.0.0.0/0 \
        --region $AWS_REGION
    
    # Allow HTTPS traffic to ALB
    aws ec2 authorize-security-group-ingress \
        --group-id $ALB_SG_ID \
        --protocol tcp \
        --port 443 \
        --cidr 0.0.0.0/0 \
        --region $AWS_REGION
    
    aws ec2 create-tags \
        --resources $ALB_SG_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-alb-sg \
        --region $AWS_REGION
    
    log_info "Created ALB security group: $ALB_SG_ID"
    
    # ECS Tasks Security Group
    ECS_SG_ID=$(aws ec2 create-security-group \
        --group-name ${PROJECT_NAME}-ecs-sg \
        --description "Security group for Web Calculator ECS tasks" \
        --vpc-id $VPC_ID \
        --region $AWS_REGION \
        --query 'GroupId' \
        --output text)
    
    # Allow traffic from ALB to ECS tasks
    aws ec2 authorize-security-group-ingress \
        --group-id $ECS_SG_ID \
        --protocol tcp \
        --port 80 \
        --source-group $ALB_SG_ID \
        --region $AWS_REGION
    
    aws ec2 create-tags \
        --resources $ECS_SG_ID \
        --tags Key=Name,Value=${PROJECT_NAME}-ecs-sg \
        --region $AWS_REGION
    
    log_info "Created ECS security group: $ECS_SG_ID"
    
    # Store security group IDs
    echo "export ALB_SG_ID=$ALB_SG_ID" >> /tmp/vpc_info.sh
    echo "export ECS_SG_ID=$ECS_SG_ID" >> /tmp/vpc_info.sh
}

# Create Application Load Balancer
create_alb() {
    log_info "Creating Application Load Balancer..."
    
    # Load VPC info
    source /tmp/vpc_info.sh
    
    # Create ALB
    ALB_ARN=$(aws elbv2 create-load-balancer \
        --name ${PROJECT_NAME}-alb \
        --subnets $SUBNET_1_ID $SUBNET_2_ID \
        --security-groups $ALB_SG_ID \
        --region $AWS_REGION \
        --query 'LoadBalancers[0].LoadBalancerArn' \
        --output text)
    
    # Wait for ALB to be available
    log_info "Waiting for ALB to become active..."
    aws elbv2 wait load-balancer-available --load-balancer-arns $ALB_ARN --region $AWS_REGION
    
    # Create Target Group
    TARGET_GROUP_ARN=$(aws elbv2 create-target-group \
        --name ${PROJECT_NAME}-tg \
        --protocol HTTP \
        --port 80 \
        --vpc-id $VPC_ID \
        --target-type ip \
        --health-check-path /health \
        --health-check-interval-seconds 30 \
        --health-check-timeout-seconds 5 \
        --healthy-threshold-count 2 \
        --unhealthy-threshold-count 3 \
        --region $AWS_REGION \
        --query 'TargetGroups[0].TargetGroupArn' \
        --output text)
    
    # Create Listener
    aws elbv2 create-listener \
        --load-balancer-arn $ALB_ARN \
        --protocol HTTP \
        --port 80 \
        --default-actions Type=forward,TargetGroupArn=$TARGET_GROUP_ARN \
        --region $AWS_REGION
    
    log_info "Created ALB and target group"
    
    # Store ALB info
    echo "export ALB_ARN=$ALB_ARN" >> /tmp/vpc_info.sh
    echo "export TARGET_GROUP_ARN=$TARGET_GROUP_ARN" >> /tmp/vpc_info.sh
}

# Create ECS Cluster and Task Definition
create_ecs_resources() {
    log_info "Creating ECS cluster and resources..."
    
    # Create ECS Cluster
    aws ecs create-cluster \
        --cluster-name ${PROJECT_NAME}-cluster \
        --region $AWS_REGION
    
    # Wait for cluster to be active
    aws ecs wait cluster-active --clusters ${PROJECT_NAME}-cluster --region $AWS_REGION
    
    log_info "Created ECS cluster: ${PROJECT_NAME}-cluster"
    
    # Create IAM role for ECS task execution
    TASK_ROLE_ARN=$(aws iam create-role \
        --role-name ${PROJECT_NAME}-task-execution-role \
        --assume-role-policy-document '{
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Effect": "Allow",
                    "Principal": {
                        "Service": "ecs-tasks.amazonaws.com"
                    },
                    "Action": "sts:AssumeRole"
                }
            ]
        }' \
        --query 'Role.Arn' \
        --output text 2>/dev/null || aws iam get-role --role-name ${PROJECT_NAME}-task-execution-role --query 'Role.Arn' --output text)
    
    # Attach policy to role
    aws iam attach-role-policy \
        --role-name ${PROJECT_NAME}-task-execution-role \
        --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy
    
    log_info "Created IAM role for ECS task execution"
    
    # Load VPC info
    source /tmp/vpc_info.sh
    
    # Create Task Definition
    cat > task-definition.json << EOF
{
    "family": "${PROJECT_NAME}-task",
    "networkMode": "awsvpc",
    "requiresCompatibilities": ["FARGATE"],
    "cpu": "512",
    "memory": "1024",
    "executionRoleArn": "$TASK_ROLE_ARN",
    "containerDefinitions": [
        {
            "name": "web-calculator",
            "image": "nginx:latest",
            "portMappings": [
                {
                    "containerPort": 80,
                    "protocol": "tcp"
                }
            ],
            "essential": true,
            "logConfiguration": {
                "logDriver": "awslogs",
                "options": {
                    "awslogs-group": "/ecs/${PROJECT_NAME}",
                    "awslogs-region": "${AWS_REGION}",
                    "awslogs-stream-prefix": "ecs"
                }
            },
            "environment": [
                {
                    "name": "NODE_ENV",
                    "value": "production"
                },
                {
                    "name": "PORT",
                    "value": "5000"
                }
            ]
        }
    ]
}
EOF
    
    # Create CloudWatch log group
    aws logs create-log-group \
        --log-group-name /ecs/${PROJECT_NAME} \
        --region $AWS_REGION || log_warn "Log group may already exist"
    
    # Register task definition
    aws ecs register-task-definition \
        --cli-input-json file://task-definition.json \
        --region $AWS_REGION
    
    # Create ECS Service
    aws ecs create-service \
        --cluster ${PROJECT_NAME}-cluster \
        --service-name ${PROJECT_NAME}-service \
        --task-definition ${PROJECT_NAME}-task \
        --desired-count 2 \
        --launch-type FARGATE \
        --network-configuration "awsvpcConfiguration={subnets=[$SUBNET_1_ID,$SUBNET_2_ID],securityGroups=[$ECS_SG_ID],assignPublicIp=ENABLED}" \
        --load-balancers "targetGroupArn=$TARGET_GROUP_ARN,containerName=web-calculator,containerPort=80" \
        --region $AWS_REGION
    
    log_info "Created ECS service"
    
    # Clean up temporary files
    rm -f task-definition.json /tmp/vpc_info.sh
}

# Create staging environment (simplified version)
create_staging_environment() {
    log_info "Creating staging environment..."
    
    # Create staging target group
    source /tmp/vpc_info.sh
    
    STAGING_TARGET_GROUP_ARN=$(aws elbv2 create-target-group \
        --name ${PROJECT_NAME}-staging-tg \
        --protocol HTTP \
        --port 80 \
        --vpc-id $VPC_ID \
        --target-type ip \
        --health-check-path /health \
        --region $AWS_REGION \
        --query 'TargetGroups[0].TargetGroupArn' \
        --output text)
    
    # Register staging task definition
    sed 's/"family": "'${PROJECT_NAME}'-task"/"family": "'${PROJECT_NAME}'-task-staging"/' task-definition.json > task-definition-staging.json
    
    aws ecs register-task-definition \
        --cli-input-json file://task-definition-staging.json \
        --region $AWS_REGION
    
    # Create staging service
    aws ecs create-service \
        --cluster ${PROJECT_NAME}-cluster \
        --service-name ${PROJECT_NAME}-service-staging \
        --task-definition ${PROJECT_NAME}-task-staging \
        --desired-count 1 \
        --launch-type FARGATE \
        --network-configuration "awsvpcConfiguration={subnets=[$SUBNET_1_ID,$SUBNET_2_ID],securityGroups=[$ECS_SG_ID],assignPublicIp=ENABLED}" \
        --load-balancers "targetGroupArn=$STAGING_TARGET_GROUP_ARN,containerName=web-calculator,containerPort=80" \
        --region $AWS_REGION
    
    rm -f task-definition-staging.json
    
    log_info "Created staging environment"
}

# Main execution
main() {
    log_info "Starting AWS infrastructure setup for Web Calculator..."
    
    check_aws_cli
    create_ecr_repository
    create_vpc
    create_security_groups
    create_alb
    create_ecs_resources
    create_staging_environment
    
    # Get ALB DNS name
    ALB_DNS=$(aws elbv2 describe-load-balancers \
        --names ${PROJECT_NAME}-alb \
        --region $AWS_REGION \
        --query 'LoadBalancers[0].DNSName' \
        --output text)
    
    log_info "✅ Infrastructure setup completed successfully!"
    echo
    echo "📋 Setup Summary:"
    echo "  - ECR Repository: ${ECR_REPOSITORY}"
    echo "  - ECS Cluster: ${PROJECT_NAME}-cluster"
    echo "  - ECS Service: ${PROJECT_NAME}-service (production)"
    echo "  - ECS Service: ${PROJECT_NAME}-service-staging (staging)"
    echo "  - Load Balancer DNS: ${ALB_DNS}"
    echo
    echo "🔧 Next Steps:"
    echo "  1. Push your Docker image to ECR: ${ECR_REPOSITORY}"
    echo "  2. Update the ECS task definition with your image URI"
    echo "  3. Deploy your application using GitHub Actions"
    echo
    echo "🌐 Your application will be available at: http://${ALB_DNS}"
    echo
}

# Run main function
main "$@"