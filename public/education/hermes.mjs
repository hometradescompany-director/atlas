/* Generated Foundry projection; do not edit source cards here. */
export const cards = [
  {
    "id": "hermes.cloudflare.zones",
    "provider": "cloudflare",
    "capability": "dns-scope",
    "title": "Discover accessible DNS zones",
    "tool": "cf",
    "argv": [
      "cf",
      "zones",
      "list"
    ],
    "purpose": "Discover accessible DNS zones",
    "quick": "cf zones list",
    "teach": "Zones represent DNS domains, not the entire Cloudflare account.",
    "systems": "Zone visibility is scoped by account and token grants; pages can be incomplete.",
    "agent": "Confirm account and token scope, then paginate as needed.",
    "source": "https://developers.cloudflare.com/cf/get-started/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/token; zone access",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/cf/get-started/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.buckets",
    "provider": "cloudflare",
    "capability": "storage",
    "title": "Discover R2 buckets",
    "tool": "cf",
    "argv": [
      "cf",
      "r2",
      "buckets",
      "list"
    ],
    "purpose": "Discover R2 buckets",
    "quick": "cf r2 buckets list",
    "teach": "A bucket is a container for objects, not a folder on this machine.",
    "systems": "Account and jurisdiction scope the inventory; bucket listing is paginated.",
    "agent": "Confirm account and jurisdiction; inspect cursor before claiming completeness.",
    "source": "https://developers.cloudflare.com/api/r2/buckets/methods/list/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/jurisdiction; bucket list authority",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/api/r2/buckets/methods/list/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.deployments",
    "provider": "cloudflare",
    "capability": "compute",
    "title": "Inspect recent Worker deployments",
    "tool": "wrangler",
    "argv": [
      "wrangler",
      "deployments",
      "list"
    ],
    "purpose": "Inspect recent Worker deployments",
    "quick": "wrangler deployments list",
    "teach": "A Worker can have several deployed versions; this view is recent deployment history.",
    "systems": "This is Worker-scoped deployment history, not an account-wide compute inventory.",
    "agent": "Identify the existing Wrangler project and Worker; inspect version/config before listing.",
    "source": "https://developers.cloudflare.com/workers/wrangler/commands/workers/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account + Worker; existing Wrangler project",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/workers/wrangler/commands/workers/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.projects",
    "provider": "gcp",
    "capability": "identity",
    "title": "Discover visible projects",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "projects",
      "list"
    ],
    "purpose": "Discover visible projects",
    "quick": "gcloud projects list",
    "teach": "Projects organise cloud resources and provide a scope for access and billing.",
    "systems": "Visible projects are not necessarily all organisation projects.",
    "agent": "Confirm active principal; distinguish visibility from completeness.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/projects/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "active principal; project visibility",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/projects/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.buckets",
    "provider": "gcp",
    "capability": "storage",
    "title": "Discover Cloud Storage buckets",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "storage",
      "buckets",
      "list"
    ],
    "purpose": "Discover Cloud Storage buckets",
    "quick": "gcloud storage buckets list",
    "teach": "Buckets contain objects and belong to projects.",
    "systems": "Project selection and bucket permissions affect scope.",
    "agent": "Confirm explicit intended project and list authority before remote execution.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/storage/buckets/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "project; storage bucket list authority",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/storage/buckets/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.instances",
    "provider": "gcp",
    "capability": "compute",
    "title": "Discover Compute Engine instances",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "compute",
      "instances",
      "list"
    ],
    "purpose": "Discover Compute Engine instances",
    "quick": "gcloud compute instances list",
    "teach": "Compute instances are virtual machines in zones.",
    "systems": "Project and zone coverage affect the inventory.",
    "agent": "Confirm intended project; inspect scope, results and pagination.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/compute/instances/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "project; compute list authority",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/compute/instances/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.subscriptions",
    "provider": "azure",
    "capability": "identity",
    "title": "Discover enabled subscriptions",
    "tool": "az",
    "argv": [
      "az",
      "account",
      "list"
    ],
    "purpose": "Discover enabled subscriptions",
    "quick": "az account list",
    "teach": "A subscription is a management and billing boundary under a tenant.",
    "systems": "Default listing is enabled subscriptions in the current cloud; cached state may differ from server state.",
    "agent": "Confirm tenant/cloud and whether the cached list is sufficient; do not change default subscription automatically.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/account?view=azure-cli-latest",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "signed-in tenant/cloud; subscription visibility",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/account?view=azure-cli-latest",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.groups",
    "provider": "azure",
    "capability": "organisation",
    "title": "Discover resource groups",
    "tool": "az",
    "argv": [
      "az",
      "group",
      "list"
    ],
    "purpose": "Discover resource groups",
    "quick": "az group list",
    "teach": "Resource groups organise related Azure resources within a subscription.",
    "systems": "A resource group is not a subscription or a physical availability zone.",
    "agent": "Confirm intended subscription and resource group read access.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/group?view=azure-cli-latest",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription; resource group read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/group?view=azure-cli-latest",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.accounts",
    "provider": "azure",
    "capability": "storage",
    "title": "Discover storage accounts",
    "tool": "az",
    "argv": [
      "az",
      "storage",
      "account",
      "list"
    ],
    "purpose": "Discover storage accounts",
    "quick": "az storage account list",
    "teach": "A storage account can expose several storage services; it is not itself a blob container.",
    "systems": "Storage accounts and containers are different levels; this lists management resources.",
    "agent": "Confirm subscription and management-plane read authority; do not request keys.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/storage/account?view=azure-cli-latest",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription; management read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/storage/account?view=azure-cli-latest",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.caller",
    "provider": "aws",
    "capability": "identity",
    "title": "Identify the current caller",
    "tool": "aws",
    "argv": [
      "aws",
      "sts",
      "get-caller-identity"
    ],
    "purpose": "Identify the current caller",
    "quick": "aws sts get-caller-identity",
    "teach": "The command identifies the AWS account and the user or role being used.",
    "systems": "Caller identity is not an inventory of all accounts or granted permissions.",
    "agent": "Confirm intended profile and identity; do not store ARN or account identifiers in receipts.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/sts/get-caller-identity.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "credential/profile; no extra IAM permission for this operation",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/sts/get-caller-identity.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.buckets",
    "provider": "aws",
    "capability": "storage",
    "title": "Discover S3 general-purpose buckets",
    "tool": "aws",
    "argv": [
      "aws",
      "s3api",
      "list-buckets"
    ],
    "purpose": "Discover S3 general-purpose buckets",
    "quick": "aws s3api list-buckets",
    "teach": "S3 buckets hold objects; this listing does not include directory buckets.",
    "systems": "Account-owned bucket inventory is not cross-account visibility; pagination matters.",
    "agent": "Confirm intended profile and list authority; paginate without claiming all bucket types.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/s3api/list-buckets.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/profile; s3:ListAllMyBuckets",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/s3api/list-buckets.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.instances",
    "provider": "aws",
    "capability": "compute",
    "title": "Discover EC2 instances",
    "tool": "aws",
    "argv": [
      "aws",
      "ec2",
      "describe-instances"
    ],
    "purpose": "Discover EC2 instances",
    "quick": "aws ec2 describe-instances",
    "teach": "EC2 instances are virtual machines; results may include recently terminated instances.",
    "systems": "Region, account and filters limit inventory; use pagination when appropriate.",
    "agent": "Confirm account, region and read policy; distinguish stopped and terminated state.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instances.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/profile/region; EC2 describe authority",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instances.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.caller",
    "provider": "cloudflare",
    "capability": "identity",
    "title": "Identify Cloudflare CLI authentication",
    "tool": "cf",
    "argv": [
      "cf",
      "auth",
      "whoami"
    ],
    "purpose": "Identify Cloudflare CLI authentication",
    "quick": "cf auth whoami",
    "teach": "Before selecting a cloud resource, identify which session is in use.",
    "systems": "The cf login and Wrangler login are distinct; identity is not a complete inventory of role grants.",
    "agent": "Inspect the intended profile; never retain credential material or raw identity output.",
    "source": "https://developers.cloudflare.com/cf/get-started/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "cf auth profile; existing sign-in",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/cf/get-started/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.vms",
    "provider": "azure",
    "capability": "compute",
    "title": "Discover Azure virtual machines",
    "tool": "az",
    "argv": [
      "az",
      "vm",
      "list"
    ],
    "purpose": "Discover Azure virtual machines",
    "quick": "az vm list",
    "teach": "A virtual machine is a compute resource running an operating system.",
    "systems": "VM inventory is scoped by subscription and optionally resource group; not every compute service is a VM.",
    "agent": "Confirm intended subscription and resource group before remote list use.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/vm",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription; VM read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/vm",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.records",
    "provider": "cloudflare",
    "capability": "dns",
    "title": "DNS record inventory",
    "tool": "cf",
    "argv": [
      "cf",
      "dns",
      "records",
      "list"
    ],
    "purpose": "DNS record inventory",
    "quick": "cf dns records list",
    "teach": "DNS records map names to destinations or other metadata.",
    "systems": "One zone and pagination; not global resolution or propagation.",
    "agent": "Confirm intended zone; verify CLI schema and read grants; inspect pagination.",
    "source": "https://developers.cloudflare.com/api/dns/records/methods/list/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "zone; DNS read authority",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/api/dns/records/methods/list/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.tunnels",
    "provider": "cloudflare",
    "capability": "networking",
    "title": "Tunnel inventory",
    "tool": "cloudflared",
    "argv": [
      "cloudflared",
      "tunnel",
      "list"
    ],
    "purpose": "Tunnel inventory",
    "quick": "cloudflared tunnel list",
    "teach": "A tunnel connects services through Cloudflare without creating a VM network.",
    "systems": "Account tunnel inventory is not a VPC or reachability test.",
    "agent": "Confirm own account; never read tunnel credentials or create routes.",
    "source": "https://developers.cloudflare.com/tunnel/reference/useful-commands/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account; authorised tunnel management identity",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/tunnel/reference/useful-commands/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.d1",
    "provider": "cloudflare",
    "capability": "databases",
    "title": "D1 database inventory",
    "tool": "wrangler",
    "argv": [
      "wrangler",
      "d1",
      "list"
    ],
    "purpose": "D1 database inventory",
    "quick": "wrangler d1 list",
    "teach": "D1 is a managed database service; listing does not query rows.",
    "systems": "Remote database metadata, scoped to account; no SQL execution.",
    "agent": "Use an existing authorised Wrangler profile; no install or query.",
    "source": "https://developers.cloudflare.com/d1/cli-commands/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account; D1 list authority",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/d1/cli-commands/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.cloudflare.versions",
    "provider": "cloudflare",
    "capability": "serverless",
    "title": "Worker version history",
    "tool": "wrangler",
    "argv": [
      "wrangler",
      "versions",
      "list"
    ],
    "purpose": "Worker version history",
    "quick": "wrangler versions list",
    "teach": "Uploaded Worker versions and active deployments are different concepts.",
    "systems": "Recent ten versions of a selected Worker, not all account functions.",
    "agent": "Confirm existing Wrangler project and Worker; no deployment or invocation.",
    "source": "https://developers.cloudflare.com/workers/wrangler/commands/workers/",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account + Worker; version read authority",
    "upstream": {
      "maintainer": "Cloudflare",
      "reference": "https://developers.cloudflare.com/workers/wrangler/commands/workers/",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.dns-zones",
    "provider": "gcp",
    "capability": "dns",
    "title": "Managed DNS zone inventory",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "dns",
      "managed-zones",
      "list"
    ],
    "purpose": "Managed DNS zone inventory",
    "quick": "gcloud dns managed-zones list",
    "teach": "A managed zone contains records for a domain namespace.",
    "systems": "Project and service location limit the returned zones.",
    "agent": "Confirm project, service location and read grants before any request.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/dns/managed-zones/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "project/location; DNS list authority",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/dns/managed-zones/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.networks",
    "provider": "gcp",
    "capability": "networking",
    "title": "VPC network inventory",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "compute",
      "networks",
      "list"
    ],
    "purpose": "VPC network inventory",
    "quick": "gcloud compute networks list",
    "teach": "A virtual network connects cloud resources using configured addressing and routes.",
    "systems": "Project-scoped network metadata; no firewall or connectivity proof.",
    "agent": "Confirm project and list grants; do not change routing.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/compute/networks/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "project; network list authority",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/compute/networks/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.sql",
    "provider": "gcp",
    "capability": "databases",
    "title": "Cloud SQL inventory",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "sql",
      "instances",
      "list"
    ],
    "purpose": "Cloud SQL inventory",
    "quick": "gcloud sql instances list",
    "teach": "A Cloud SQL instance hosts managed SQL databases.",
    "systems": "Project-scoped instance metadata; not schemas or table contents.",
    "agent": "Confirm project and list grants; never query data or fetch credentials.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/sql/instances/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "project; instance list authority",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/sql/instances/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.gcp.run",
    "provider": "gcp",
    "capability": "serverless",
    "title": "Cloud Run service inventory",
    "tool": "gcloud",
    "argv": [
      "gcloud",
      "run",
      "services",
      "list"
    ],
    "purpose": "Cloud Run service inventory",
    "quick": "gcloud run services list",
    "teach": "Cloud Run hosts services without requiring you to operate individual servers.",
    "systems": "Project and regional endpoint selection affect scope.",
    "agent": "Confirm project and location; list only; never invoke or deploy.",
    "source": "https://docs.cloud.google.com/sdk/gcloud/reference/run/services/list",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "project/region; service list authority",
    "upstream": {
      "maintainer": "Google Cloud",
      "reference": "https://docs.cloud.google.com/sdk/gcloud/reference/run/services/list",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.dns-zones",
    "provider": "azure",
    "capability": "dns",
    "title": "Azure DNS zone inventory",
    "tool": "az",
    "argv": [
      "az",
      "network",
      "dns",
      "zone",
      "list"
    ],
    "purpose": "Azure DNS zone inventory",
    "quick": "az network dns zone list",
    "teach": "A public DNS zone manages a domain namespace.",
    "systems": "Subscription and optionally resource group; private DNS has a separate command family.",
    "agent": "Confirm subscription, group and read grants; no import or update.",
    "source": "https://learn.microsoft.com/cli/azure/network/dns/zone",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription/group; DNS read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/cli/azure/network/dns/zone",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.vnets",
    "provider": "azure",
    "capability": "networking",
    "title": "Virtual network inventory",
    "tool": "az",
    "argv": [
      "az",
      "network",
      "vnet",
      "list"
    ],
    "purpose": "Virtual network inventory",
    "quick": "az network vnet list",
    "teach": "Virtual networks are logical networks that connect Azure resources.",
    "systems": "Subscription and group; pagination and permissions affect visibility.",
    "agent": "Confirm intended subscription and read grants; no edits to network resources.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/network/vnet",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription/group; VNet read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/network/vnet",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.sql-servers",
    "provider": "azure",
    "capability": "databases",
    "title": "Azure SQL logical server inventory",
    "tool": "az",
    "argv": [
      "az",
      "sql",
      "server",
      "list"
    ],
    "purpose": "Azure SQL logical server inventory",
    "quick": "az sql server list",
    "teach": "A logical SQL server groups managed databases; it is not a VM.",
    "systems": "Subscription/group; not database rows or complete SQL estate.",
    "agent": "Confirm scope and management read permission; avoid admin expansion.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/sql/server",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription/group; management read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/sql/server",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.azure.functionapps",
    "provider": "azure",
    "capability": "serverless",
    "title": "Function App inventory",
    "tool": "az",
    "argv": [
      "az",
      "functionapp",
      "list"
    ],
    "purpose": "Function App inventory",
    "quick": "az functionapp list",
    "teach": "A function app is a container for one or more deployed functions.",
    "systems": "Subscription/group; app metadata does not prove individual function health.",
    "agent": "Confirm scope; do not fetch keys, invoke or deploy functions.",
    "source": "https://learn.microsoft.com/en-us/cli/azure/functionapp",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "subscription/group; app read authority",
    "upstream": {
      "maintainer": "Microsoft Azure",
      "reference": "https://learn.microsoft.com/en-us/cli/azure/functionapp",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.hosted-zones",
    "provider": "aws",
    "capability": "dns",
    "title": "Hosted zone inventory",
    "tool": "aws",
    "argv": [
      "aws",
      "route53",
      "list-hosted-zones"
    ],
    "purpose": "Hosted zone inventory",
    "quick": "aws route53 list-hosted-zones",
    "teach": "Hosted zones contain DNS records for public or private domains.",
    "systems": "Account scope; paginated; not a DNS propagation check.",
    "agent": "Confirm account/profile and permissions; paginate without changing records.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/route53/list-hosted-zones.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/profile; Route 53 list authority",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/route53/list-hosted-zones.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.vpcs",
    "provider": "aws",
    "capability": "networking",
    "title": "VPC inventory",
    "tool": "aws",
    "argv": [
      "aws",
      "ec2",
      "describe-vpcs"
    ],
    "purpose": "VPC inventory",
    "quick": "aws ec2 describe-vpcs",
    "teach": "A VPC is an isolated virtual network within an AWS region.",
    "systems": "Account and region; filters and pagination affect completeness.",
    "agent": "Confirm profile and region; do not change security groups or routes.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-vpcs.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/profile/region; EC2 describe authority",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-vpcs.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.rds",
    "provider": "aws",
    "capability": "databases",
    "title": "RDS instance inventory",
    "tool": "aws",
    "argv": [
      "aws",
      "rds",
      "describe-db-instances"
    ],
    "purpose": "RDS instance inventory",
    "quick": "aws rds describe-db-instances",
    "teach": "Managed database instances are infrastructure, not their stored rows.",
    "systems": "Region/account; can include Neptune or DocumentDB; inspect engine.",
    "agent": "Confirm scope and permission; no connection or queries.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/rds/describe-db-instances.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/profile/region; RDS describe authority",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/rds/describe-db-instances.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  },
  {
    "id": "hermes.aws.lambda",
    "provider": "aws",
    "capability": "serverless",
    "title": "Lambda function inventory",
    "tool": "aws",
    "argv": [
      "aws",
      "lambda",
      "list-functions"
    ],
    "purpose": "Lambda function inventory",
    "quick": "aws lambda list-functions",
    "teach": "Lambda executes functions on demand; listing does not run them.",
    "systems": "Region/account; pagination and version selection affect visibility.",
    "agent": "Confirm profile and region; do not invoke, fetch secrets or deploy.",
    "source": "https://docs.aws.amazon.com/cli/latest/reference/lambda/list-functions.html",
    "boundary": "Plan only. No remote API calls from Atlas. Verify scope, access and possible request charges before manual use.",
    "execution": "plan-only",
    "scope": "account/profile/region; Lambda list authority",
    "upstream": {
      "maintainer": "Amazon Web Services",
      "reference": "https://docs.aws.amazon.com/cli/latest/reference/lambda/list-functions.html",
      "status": "official documentation retrieved; command not executed",
      "checked": "2026-12-31"
    },
    "prerequisites": [
      "understand intended provider identity",
      "select target scope",
      "review read authority and cost policy"
    ],
    "check": "Which scope limits the result, and what would make this evidence incomplete?"
  }
];
export const lenses = ["quick", "teach", "systems", "agent"];
export function filterCards({ search = "", provider = "all", domain = "all", lens = "teach" } = {}) {
  if (!lenses.includes(lens)) return [];
  const query = search.trim().toLowerCase();
  return cards.filter((card) =>
    (provider === "all" || provider === card.provider) &&
    (domain === "all" || domain === card.capability) &&
    [card.id, card.title, card.purpose, card.scope, card.quick, card[lens]].join(" ").toLowerCase().includes(query)
  );
}
function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}
if (typeof document !== "undefined") {
  const search = document.getElementById("search");
  const provider = document.getElementById("provider");
  const domain = document.getElementById("domain");
  const lens = document.getElementById("lens");
  const target = document.getElementById("cards");
  const domains = [...new Set(cards.map((c) => c.capability))].sort();
  for (const value of domains) {
    const option = element("option", value);
    option.value = value;
    domain.append(option);
  }
  function render() {
    const visible = filterCards({ search: search.value, provider: provider.value, domain: domain.value, lens: lens.value });
    document.getElementById("count").textContent = visible.length + " references";
    target.replaceChildren();
    for (const card of visible) {
      const article = document.createElement("article");
      const title = element("h2", card.title);
      title.id = card.id;
      article.setAttribute("aria-labelledby", card.id);
      article.append(element("small", card.upstream.maintainer + " · " + card.capability), title,
        element("p", card[lens.value]), element("code", card.quick),
        element("p", "Scope: " + card.scope), element("small", card.boundary));
      const practice = document.createElement("details");
      practice.append(element("summary", "Practice and self-check"), element("p", card.check));
      const answer = document.createElement("details");
      answer.append(element("summary", "Reveal reference answer"), element("p", card.systems));
      practice.append(answer);
      article.append(practice);
      const source = element("a", "Upstream documentation");
      source.href = card.source;
      source.rel = "noreferrer";
      article.append(source);
      target.append(article);
    }
  }
  search.addEventListener("input", render);
  for (const field of [provider, domain, lens]) field.addEventListener("change", render);
  render();
}
