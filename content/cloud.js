S2S.topic({
id: "cloud",
title: "Cloud basics",
blurb: "Store data in object storage, run compute you rent by the minute, give each program only the permissions it needs, and keep the bill under control. AWS in depth, with GCP and Azure equivalents.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Explain regions, object storage, compute and managed services
@goal Map the main AWS services to their GCP and Azure equivalents
@goal Set up an account safely: MFA, no root keys, a budget alert
@goal Use the AWS CLI to create a bucket and copy data in and out
@goal Estimate what storage and data transfer will cost

## What "the cloud" gives you
Renting someone else's computers by the second, through an API. The pieces you will use most:
- **Object storage** (S3): files ("objects") in "buckets", addressed as §s3://bucket/key§. Practically unlimited, very durable, not a normal file system.
- **Compute**: virtual machines (EC2), containers on managed clusters, batch job queues (AWS Batch), serverless functions (Lambda).
- **Managed services**: databases, warehouses, queues and AI APIs that someone else operates.
- **Identity and access management** (IAM): who may do what to which resource.
Everything lives in a **region** (§eu-central-1§ = Frankfurt). Keep data and compute in the same region: it is faster and avoids transfer charges, and it matters for data protection rules (GDPR, patient data).

¦ Need ¦ AWS ¦ Google Cloud ¦ Azure
¦ Object storage ¦ S3 ¦ Cloud Storage ¦ Blob Storage
¦ Virtual machines ¦ EC2 ¦ Compute Engine ¦ Virtual Machines
¦ Batch job queue ¦ AWS Batch ¦ Batch ¦ Azure Batch
¦ Serverless functions ¦ Lambda ¦ Cloud Run functions ¦ Azure Functions
¦ Containers (serverless) ¦ ECS on Fargate ¦ Cloud Run ¦ Container Apps
¦ Kubernetes ¦ EKS ¦ GKE ¦ AKS
¦ Data warehouse ¦ Redshift / Athena ¦ BigQuery ¦ Synapse / Fabric
¦ Identity ¦ IAM ¦ IAM ¦ Entra ID + RBAC
¦ Genomics workflows ¦ AWS HealthOmics ¦ (Batch + Nextflow) ¦ (Batch + Nextflow)

## Set up an account safely
1. Turn on multi-factor authentication (MFA) for the root user, then stop using root.
2. Create a day-to-day user through **IAM Identity Center** (single sign-on) with only the permissions you need.
3. Create a **budget** with an e-mail alert (Billing and Cost Management → Budgets), for example at 10 USD.
4. Never create access keys for the root user, and never commit keys to Git.
!> Leaked access keys in a public GitHub repository are found by bots within minutes and used to start expensive machines. Use short-lived SSO credentials; if a key leaks, deactivate it immediately.

## The AWS CLI
~~~bash
# install AWS CLI v2 (see docs for your OS), then:
aws configure sso                 # log in through IAM Identity Center
aws sts get-caller-identity       # who am I? (always check first)

aws s3 mb s3://my-lab-data-2026 --region eu-central-1   # make bucket (names are global)
aws s3 cp results.tsv s3://my-lab-data-2026/project1/
aws s3 ls s3://my-lab-data-2026/project1/
aws s3 sync data/raw/ s3://my-lab-data-2026/project1/raw/ --dryrun   # preview
aws s3 sync data/raw/ s3://my-lab-data-2026/project1/raw/
aws s3 cp s3://my-lab-data-2026/project1/results.tsv .
~~~
§aws s3 sync§ is like rsync: it copies only new or changed files. Note there are no real folders: §project1/raw/§ is just a prefix of the object key.

## Storage classes and cost basics
¦ S3 class ¦ For ¦ Rough idea
¦ Standard ¦ data used often ¦ about 0.023 USD per GB-month (us-east-1)
¦ Intelligent-Tiering ¦ unknown access patterns ¦ moves objects to cheaper tiers automatically
¦ Glacier Instant / Flexible ¦ archives read rarely ¦ much cheaper storage, retrieval fees
¦ Glacier Deep Archive ¦ raw FASTQ you must keep for years ¦ cheapest; retrieval takes hours
The bill has three parts: **storage** (GB-months), **requests** (per thousand operations) and **data transfer out** to the internet (often around 0.09 USD per GB). Uploading is free; downloading a 2 TB dataset is not. Prices vary by region and change: always check the official pricing pages and the AWS Pricing Calculator.

@ex
A collaborator in another country needs 500 GB of BAM files from your S3 bucket each month. Which cost dominates, and what can you do?
@hint
Look at the three parts of the bill.
@sol
Data transfer out (roughly 45 USD per month at about 0.09 USD per GB) is larger than storing 500 GB in Standard (about 11.5 USD). Options: share only the derived files they need (VCFs, counts), let them run compute in the same region, or use "Requester Pays" so their account pays for transfer.

@ex
Create a bucket, upload a folder, list it, then delete the bucket completely using the CLI.
@hint
§aws s3 rb§ removes a bucket; §--force§ deletes the contents first.
@sol
~~~bash
aws s3 mb s3://yourname-test-2026 --region eu-central-1
aws s3 sync ./demo s3://yourname-test-2026/demo/
aws s3 ls --recursive --human-readable --summarize s3://yourname-test-2026/
aws s3 rb s3://yourname-test-2026 --force
~~~

@ex
Fill in the equivalents: AWS Batch, S3, Lambda for Google Cloud and Azure.
@hint
Use the comparison table, then check one row against the official comparison page.
@sol
Batch → Google Cloud Batch / Azure Batch; S3 → Cloud Storage / Blob Storage; Lambda → Cloud Run functions / Azure Functions.

@ex
**In the terminal:** a command fails with §AccessDenied§. Before changing any permission, find out which identity, profile and region your CLI is actually using, and switch to the profile §lab§ for the rest of the session.
@hint
§aws configure list§ shows where each setting comes from (environment, config file). §AWS_PROFILE§ selects a named profile for every following command.
@sol
~~~bash
aws configure list                  # profile, credentials source and region in use
aws configure list-profiles         # all profiles in ~/.aws/config
export AWS_PROFILE=lab              # use this profile from now on
aws sso login                       # refresh the SSO session if it expired
aws sts get-caller-identity --query Arn --output text
aws configure get region
~~~
Very often the "permission problem" is simply the wrong profile or region (the bucket lives in §eu-central-1§, the CLI is pointed at §us-east-1§).

@ex
**In the terminal:** report the total size of §s3://my-lab-data-2026/project1/§ and list its five largest objects, biggest first.
@hint
§aws s3 ls --recursive --summarize§ prints totals at the end. For sorting, §aws s3api list-objects-v2§ accepts a JMESPath §--query§ with §sort_by§ and §reverse§.
@sol
~~~bash
aws s3 ls s3://my-lab-data-2026/project1/ --recursive --human-readable --summarize | tail -n 2

aws s3api list-objects-v2 --bucket my-lab-data-2026 --prefix project1/ \
  --query "reverse(sort_by(Contents, &Size))[:5].[Key, Size]" --output table
~~~
The CLI handles pagination for you here. Sizes from §s3api§ are in bytes.

@project
Create a free-tier AWS account (or use your institution's), lock it down (MFA, SSO user, 5 USD budget alert), then write §upload.sh§ that syncs a results folder to S3 with a dry run first and prints the total size stored. In the README, estimate the monthly cost of keeping 1 TB of FASTQ in Standard versus Deep Archive, with links to the pricing pages you used.

@res docs | AWS CLI: using high-level S3 commands | https://docs.aws.amazon.com/cli/latest/userguide/cli-services-s3-commands.html | cp, sync, ls, mb and rb with examples.
@res docs | Amazon S3 user guide | https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html | Buckets, objects, storage classes and permissions.
@res docs | AWS Budgets | https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html | Set alerts before you spend.
@res tool | AWS Pricing Calculator | https://calculator.aws/ | Estimate storage, compute and transfer.
@res docs | Google Cloud: compare AWS and Azure services | https://cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison | Official service mapping across the three clouds.
@res course | AWS Skill Builder | https://skillbuilder.aws/ | Free official courses; start with "AWS Cloud Practitioner Essentials".
@res video | Amazon Web Services on YouTube | https://www.youtube.com/@AmazonWebServices | Official tutorials and conference talks; search for S3 and IAM basics.
@res blog | Last Week in AWS | https://www.lastweekinaws.com/ | Weekly newsletter and blog, especially good on AWS costs and billing surprises.

@check I can explain object storage versus a normal file system
@check I know the GCP and Azure names for S3, EC2, Batch and Lambda
@check My account has MFA, an SSO user and a budget alert
@check I copy and sync data to and from S3 with the CLI, using dry runs
@check I can estimate storage and transfer costs for a dataset
@check I never put access keys in code or Git
@check I check my identity, profile and region from the CLI before debugging permissions
`,

intermediate: String.raw`
@time 8–10 h
@goal Write least-privilege IAM policies and use roles instead of keys
@goal Launch, connect to and shut down an EC2 instance
@goal Choose an instance type and use spot instances safely
@goal Access S3 from Python with boto3
@goal Apply lifecycle rules and tags to control cost

## IAM in practice
- A **policy** is a JSON document of allowed (or denied) actions on resources.
- A **user** is a person or program with long-term credentials (avoid for programs).
- A **role** is a set of permissions that a person, an EC2 instance or a Batch job **assumes**, receiving temporary credentials. Prefer roles everywhere.
- **Least privilege**: grant only the actions needed, on only the resources needed.
~~~json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListProjectPrefix",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::my-lab-data-2026",
      "Condition": {"StringLike": {"s3:prefix": ["project1/*"]}}
    },
    {
      "Sid": "ReadWriteProjectObjects",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::my-lab-data-2026/project1/*"
    }
  ]
}
~~~
Note that §ListBucket§ applies to the bucket ARN while §GetObject§ applies to object ARNs (with §/*§). Mixing these up is the most common reason a policy "does not work".
!> Never use §"Action": "*"§ with §"Resource": "*"§ for an application. Also keep S3 **Block Public Access** turned on (the default) unless you truly publish data.

## EC2: a machine for an afternoon
~~~bash
# find a recent Amazon Linux 2023 image ID via a public SSM parameter
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
      --query Parameter.Value --output text)

aws ec2 create-key-pair --key-name lab-key --query KeyMaterial --output text > lab-key.pem
chmod 400 lab-key.pem

aws ec2 run-instances --image-id "$AMI" --instance-type t3.large --key-name lab-key \
  --iam-instance-profile Name=lab-s3-access \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=project,Value=project1}]'

aws ec2 describe-instances --filters Name=tag:project,Values=project1 \
  --query 'Reservations[].Instances[].[InstanceId,State.Name,PublicIpAddress]' --output table

ssh -i lab-key.pem ec2-user@<public-ip>
aws ec2 terminate-instances --instance-ids i-0123456789abcdef0   # when finished
~~~
The instance profile attaches a role, so code on the machine can read S3 without any keys. **Stopped** instances still pay for their disks; **terminated** ones are gone. A security group that allows SSH should allow it only from your IP, or use Session Manager instead of SSH.

## Choosing instances
¦ Family ¦ Optimised for ¦ Bioinformatics example
¦ t, m (general) ¦ balanced CPU and memory ¦ small scripts, notebooks
¦ c (compute) ¦ many CPUs ¦ alignment, variant calling
¦ r, x (memory) ¦ lots of RAM ¦ genome assembly, large single-cell objects
¦ g, p (GPU) ¦ GPUs ¦ deep learning, GPU basecalling
¦ i (storage) ¦ fast local NVMe ¦ heavy temporary I/O
**Spot instances** use spare capacity at a large discount (often 60–90%) but can be reclaimed with two minutes' notice. Use them for work that can restart: batch jobs and pipeline tasks with retries. **Savings Plans / reserved instances** reduce the price of steady, always-on usage.

## boto3: S3 from Python
~~~python
import boto3
s3 = boto3.client("s3")             # credentials come from SSO profile or role

s3.upload_file("counts.tsv", "my-lab-data-2026", "project1/counts.tsv")

paginator = s3.get_paginator("list_objects_v2")      # >1000 objects need pages
for page in paginator.paginate(Bucket="my-lab-data-2026", Prefix="project1/"):
    for obj in page.get("Contents", []):
        print(obj["Key"], obj["Size"])

url = s3.generate_presigned_url("get_object",          # temporary share link
        Params={"Bucket": "my-lab-data-2026", "Key": "project1/counts.tsv"},
        ExpiresIn=3600)
~~~
pandas and DuckDB can read §s3://§ paths directly (pandas through §s3fs§; DuckDB through its §httpfs§ extension).

## Lifecycle rules and tags
~~~json
{"Rules": [{
  "ID": "archive-raw-fastq",
  "Filter": {"Prefix": "project1/raw/"},
  "Status": "Enabled",
  "Transitions": [{"Days": 30, "StorageClass": "DEEP_ARCHIVE"}],
  "AbortIncompleteMultipartUpload": {"DaysAfterInitiation": 7}
}]}
~~~
~~~bash
aws s3api put-bucket-lifecycle-configuration --bucket my-lab-data-2026 \
  --lifecycle-configuration file://lifecycle.json
~~~
**Tag** every resource with §project§ and §owner§, then activate them as cost allocation tags so Cost Explorer shows who spent what.

@ex
Write a policy allowing a program to read (but not write or delete) everything under §s3://refs-bucket/genomes/§ and list that prefix.
@hint
Two statements: §s3:ListBucket§ on the bucket with a prefix condition, §s3:GetObject§ on the object ARN.
@sol
~~~json
{"Version": "2012-10-17", "Statement": [
  {"Effect": "Allow", "Action": "s3:ListBucket",
   "Resource": "arn:aws:s3:::refs-bucket",
   "Condition": {"StringLike": {"s3:prefix": ["genomes/*"]}}},
  {"Effect": "Allow", "Action": "s3:GetObject",
   "Resource": "arn:aws:s3:::refs-bucket/genomes/*"}
]}
~~~

@ex
Your 8-hour assembly job needs 256 GB RAM. You ran it on spot and it was interrupted after 6 hours. What should you change?
@hint
Can the job resume? What would on-demand cost compared with losing 6 hours repeatedly?
@sol
A long job that cannot checkpoint is a poor fit for spot. Run it on-demand (a memory-optimised r-family instance), or make it resumable (checkpoint to S3) and keep spot. Keep spot for short, retryable tasks such as per-sample alignment.

@ex
List all objects larger than 1 GB under a prefix with boto3 and print their total size in GB.
@hint
Use the paginator and sum §obj["Size"]§ where it exceeds §1024**3§.
@sol
~~~python
import boto3
s3 = boto3.client("s3"); total = 0
for page in s3.get_paginator("list_objects_v2").paginate(Bucket="my-lab-data-2026", Prefix="project1/"):
    for o in page.get("Contents", []):
        if o["Size"] > 1024**3:
            print(o["Key"]); total += o["Size"]
print(round(total / 1024**3, 1), "GB")
~~~

@ex
**In the terminal:** do a "forgotten resources" sweep. In every region enabled for your account, list instances that are running or stopped and EBS volumes that are not attached to anything.
@hint
§aws ec2 describe-regions --query "Regions[].RegionName" --output text§ gives the region names; loop over them and pass §--region§. Unattached volumes have the status §available§.
@sol
~~~bash
for r in $(aws ec2 describe-regions --query "Regions[].RegionName" --output text); do
  echo "== $r"
  aws ec2 describe-instances --region "$r" \
    --filters Name=instance-state-name,Values=running,stopped \
    --query "Reservations[].Instances[].[InstanceId, InstanceType, State.Name]" --output text
  aws ec2 describe-volumes --region "$r" --filters Name=status,Values=available \
    --query "Volumes[].[VolumeId, Size, CreateTime]" --output text
done
~~~
Anything listed is costing money. Stopped instances still pay for their volumes, and unattached volumes pay full price for doing nothing.

@ex
**In the terminal:** before attaching the read-only policy from exercise 1 to a role, test it with the IAM policy simulator from the CLI: §GetObject§ on a genome file should be allowed, §PutObject§ and §DeleteObject§ denied.
@hint
§aws iam simulate-custom-policy§ evaluates a policy document you pass with §file://§, for the actions and resource ARNs you list.
@sol
~~~bash
aws iam simulate-custom-policy \
  --policy-input-list file://refs-read.json \
  --action-names s3:GetObject s3:PutObject s3:DeleteObject \
  --resource-arns arn:aws:s3:::refs-bucket/genomes/hg38.fa \
  --query "EvaluationResults[].[EvalActionName, EvalDecision]" --output table
~~~
Expected: §s3:GetObject allowed§, the other two §implicitDeny§. Testing policies this way is much faster than deploying them and waiting for a job to fail.

@project
Create a role with a least-privilege S3 policy for one project prefix, launch a tagged EC2 instance with that role, run a small analysis (e.g. FastQC on files pulled from S3, results pushed back with boto3), then terminate it. Add a lifecycle rule archiving raw data after 30 days. Document every command, the policy, and the actual cost from Cost Explorer.

@res docs | IAM policies and permissions | https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies.html | Policy structure and evaluation logic.
@res docs | IAM security best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html | Roles, temporary credentials and least privilege.
@res docs | Amazon EC2 instance types | https://aws.amazon.com/ec2/instance-types/ | Families and sizes.
@res docs | Boto3 S3 guide | https://boto3.amazonaws.com/v1/documentation/api/latest/guide/s3.html | Uploads, downloads, paginators and presigned URLs.
@res docs | S3 lifecycle configuration | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html | Transitions and expirations.
@res tool | IAM policy simulator | https://policysim.aws.amazon.com/ | Test what a policy allows before using it.
@res practice | flAWS | http://flaws.cloud/ | A free hands-on game about real S3 and IAM misconfigurations and how attackers use them.
@res blog | AWS Security Blog | https://aws.amazon.com/blogs/security/ | Official posts on IAM, least privilege and data protection.

@check I write least-privilege policies and know bucket versus object ARNs
@check I use roles and instance profiles instead of access keys
@check I launch, tag, connect to and terminate EC2 instances from the CLI
@check I choose instance families for CPU, memory or GPU workloads
@check I know when spot instances are a good or bad fit
@check I read and write S3 from Python with paginated listing
@check I configured a lifecycle rule and cost allocation tags
@check I find forgotten instances and volumes across regions with a shell loop
`,

advanced: String.raw`
@time 10–12 h
@goal Run Nextflow pipelines on AWS Batch with an S3 work directory
@goal Describe infrastructure as code with Terraform
@goal Design a secure, cost-aware architecture for a genomics workload
@goal Monitor and attribute costs, and set guardrails
@goal Know the managed alternatives (Seqera Platform, AWS HealthOmics, Google Batch)

## Nextflow on AWS Batch
AWS Batch runs container jobs from a **job queue** on a **compute environment** (EC2 or spot instances it starts and stops for you). Nextflow submits each process as a Batch job and stores intermediate files in S3.
~~~groovy
// nextflow.config
profiles {
  awsbatch {
    process.executor = 'awsbatch'
    process.queue    = 'nf-spot-queue'
    workDir          = 's3://my-lab-nf-work/work'
    aws.region       = 'eu-central-1'
    aws.batch.cliPath = '/home/ec2-user/miniconda/bin/aws'  // only if your AMI ships the CLI this way
    process.errorStrategy = { task.exitStatus in [137, 143] ? 'retry' : 'terminate' }
    process.maxRetries = 3
  }
}
~~~
~~~bash
nextflow run nf-core/rnaseq -r 3.19.0 -profile awsbatch \
  --input s3://my-lab-data-2026/project1/samplesheet.csv \
  --outdir s3://my-lab-data-2026/project1/results \
  --genome GRCh38 -resume
~~~
Simpler today: enable **Fusion** with **Wave** (from Seqera) so tasks read and write S3 as if it were a local file system, without an AWS CLI inside the image (§fusion.enabled = true§, §wave.enabled = true§). Exit codes 137 and 143 usually mean the task was killed (memory or spot reclaim), so retrying them is sensible.
!> The S3 work directory grows with every run and is never cleaned automatically. Add a lifecycle rule that expires §work/§ objects after a few days, and copy final results to a separate prefix.

## Infrastructure as code
Clicking in the console is fine for learning, but not reproducible. Terraform (or its open-source fork OpenTofu) describes resources in files you review and version:
~~~hcl
terraform {
  required_providers { aws = { source = "hashicorp/aws", version = "~> 6.0" } }
}
provider "aws" { region = "eu-central-1" }

resource "aws_s3_bucket" "work" {
  bucket = "my-lab-nf-work"
  tags   = { project = "project1", owner = "me" }
}

resource "aws_s3_bucket_lifecycle_configuration" "work" {
  bucket = aws_s3_bucket.work.id
  rule {
    id     = "expire-work"
    status = "Enabled"
    filter { prefix = "work/" }
    expiration { days = 7 }
  }
}
~~~
~~~bash
terraform init      # download providers
terraform plan      # show what would change: read it every time
terraform apply     # make the changes
terraform destroy   # remove everything this config created
~~~
Store Terraform state remotely (an S3 backend) when more than one person works on it, and never commit state files: they can contain secrets.

## Reference architecture for a genomics project
¦ Concern ¦ Choice
¦ Data at rest ¦ S3, encryption on (default SSE-S3, or SSE-KMS for stricter control), Block Public Access, versioning for results
¦ Compute ¦ AWS Batch with a spot queue and an on-demand fallback queue
¦ Network ¦ private subnets; an S3 gateway endpoint so traffic to S3 avoids NAT charges
¦ Access ¦ SSO for people, roles for jobs, one prefix or bucket per project
¦ Audit ¦ CloudTrail on, logs kept in a separate account or bucket
¦ Cost ¦ tags, budgets per project, lifecycle on work and raw data
¦ Sensitive data ¦ check consent and regulations (GDPR, HIPAA) before choosing a region and service

## Cost control as a habit
- Turn on **Cost Explorer** and look at it weekly, grouped by tag.
- **AWS Budgets** actions can notify or apply restrictive policies when a threshold is crossed.
- NAT gateways, idle load balancers, unattached EBS volumes and forgotten GPU instances are the classic surprise bills.
- For bursty pipelines, spot + autoscaling to zero (Batch min vCPUs = 0) means you pay nothing when idle.

## Managed alternatives
¦ Option ¦ What it adds
¦ Seqera Platform ¦ launches and monitors Nextflow runs on any cloud or HPC; creates Batch environments for you
¦ AWS HealthOmics ¦ managed workflow runs (Nextflow, WDL, CWL) and genomics-optimised storage
¦ Google Cloud Batch ¦ Nextflow executor §google-batch§ with Cloud Storage work directories
¦ Azure Batch ¦ Nextflow executor §azurebatch§ with Blob Storage

@ex
A Nextflow run on Batch fails with tasks exiting 137 after a few minutes on spot. List two possible causes and the configuration that handles each.
@hint
137 = killed by SIGKILL.
@sol
(1) Out of memory: increase memory on retry, e.g. §memory = { 8.GB * task.attempt }§ with §errorStrategy 'retry'§. (2) Spot reclaim: retry on 137/143 with §maxRetries§, and keep an on-demand queue for the final attempt if needed (Batch can also retry via §aws.batch.maxSpotAttempts§).

@ex
Write Terraform for a private S3 bucket with versioning enabled and public access blocked.
@hint
Separate resources: §aws_s3_bucket_versioning§ and §aws_s3_bucket_public_access_block§.
@sol
~~~hcl
resource "aws_s3_bucket" "results" { bucket = "my-lab-results-2026" }

resource "aws_s3_bucket_versioning" "results" {
  bucket = aws_s3_bucket.results.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_public_access_block" "results" {
  bucket                  = aws_s3_bucket.results.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
~~~

@ex
Your monthly bill jumped by 300 USD and most of it is "NAT Gateway data processing". What happened and how do you fix it?
@hint
Batch instances in private subnets download data from S3.
@sol
Traffic from private subnets to S3 went through a NAT gateway, which charges per GB processed. Add an S3 gateway VPC endpoint (free) to the route tables of the private subnets so S3 traffic bypasses NAT. Also check for container image pulls that could be cached or served from ECR in the same region.

@ex
**In the terminal:** go through a full, careful Terraform cycle for the results bucket: format, validate, save a plan to a file, apply exactly that plan, list what Terraform now manages, then rename the bucket and read what the new plan says.
@hint
§terraform plan -out=tfplan§ saves the plan; §terraform apply tfplan§ applies it without asking again. In a plan, §~§ means update in place and §-/+§ means destroy and re-create.
@sol
~~~bash
terraform fmt && terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform state list
# edit: bucket = "my-lab-results-2026-v2"
terraform plan
~~~
Renaming an S3 bucket is not possible in place, so the plan shows §-/+ ... must be replaced§: the old bucket (and with §force_destroy§, its contents) would be deleted. Reading plans for "replace" and "destroy" lines before every apply is the habit that prevents data loss.

@ex
**In the terminal:** a Nextflow run on AWS Batch finished with errors. Find which tasks failed and with what exit code, then read the error output of one failed task straight from S3.
@hint
§nextflow log§ lists runs; with a run name it lists tasks, §-f§ picks fields and §-F§ filters. Each task's work directory contains §.command.err§ and §.command.log§.
@sol
~~~bash
nextflow log                                           # find the run name, e.g. tiny_curie
nextflow log tiny_curie -f name,status,exit,workdir -F 'status == "FAILED"'
aws s3 cp s3://my-lab-nf-work/work/3f/1a2b3c.../.command.err -    # "-" prints to the terminal
aws batch list-jobs --job-queue nf-spot-queue --job-status FAILED \
  --query "jobSummaryList[].[jobName, statusReason]" --output table
~~~
The Batch §statusReason§ tells you whether the host was reclaimed (spot) or the container exited on its own; §.command.err§ tells you why the tool itself failed.

@project
With Terraform, create an S3 work bucket (7-day expiry), a results bucket (versioned, private), a Batch compute environment on spot with minimum 0 vCPUs, a job queue and the IAM roles. Run §nf-core/rnaseq -profile test§ on it, then §terraform destroy§. Report total cost from Cost Explorer and draw the architecture in the README. (Using the Seqera Platform's free tier to create the Batch environment is an acceptable shortcut; explain what it created.)

@res docs | Nextflow: Amazon Web Services | https://www.nextflow.io/docs/latest/aws.html | Batch executor, S3 work directories and required permissions.
@res docs | AWS Batch user guide | https://docs.aws.amazon.com/batch/latest/userguide/what-is-batch.html | Compute environments, job queues and spot.
@res course | Terraform: Get started on AWS | https://developer.hashicorp.com/terraform/tutorials/aws-get-started | Official hands-on tutorial.
@res docs | Seqera: Fusion file system | https://docs.seqera.io/fusion | How Fusion lets tasks use S3 as a local file system.
@res docs | AWS Well-Architected: cost optimization pillar | https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html | Principles and practices for keeping cloud costs in check.
@res docs | AWS HealthOmics | https://docs.aws.amazon.com/omics/latest/dev/what-is-healthomics.html | Managed workflows for genomics.
@res book | Terraform: Up & Running (Yevgeniy Brikman) | https://www.terraformupandrunning.com/ | The standard book on Terraform: state, modules, testing and team workflows.
@res blog | Seqera blog | https://seqera.io/blog/ | Articles on running Nextflow in the cloud, Fusion, Wave and cost tuning.

@check I ran a Nextflow pipeline on AWS Batch (or another cloud batch service) with an object-store work directory
@check I handle spot interruptions and memory kills with retries
@check I create and destroy cloud resources with Terraform plan and apply
@check I can design storage, compute, network and access for a genomics project
@check I can explain and prevent the common surprise costs (NAT, idle resources, work directories)
@check I know the managed options and when they save time
@check I read Terraform plans for replacements and debug failed cloud tasks from the terminal
`
}
});
