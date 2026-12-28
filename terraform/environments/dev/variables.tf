
variable "subscription_id" {
  description = "Azure subscription ID"
  type        = string
}

variable "resource_group_name" {
  description = "CloudCart Resource Group"
  type        = string
}

variable "location" {
  description = "Azure region"
  type        = string
  default     = "Central India"
}

variable "acr_name" {
  description = "Globally unique ACR name"
  type        = string
}

variable "acr_sku" {
  description = "ACR SKU"
  type        = string
  default     = "Basic"
}

variable "aks_name" {
  description = "AKS cluster name"
  type        = string
}

variable "dns_prefix" {
  description = "AKS DNS prefix"
  type        = string
}

variable "kubernetes_version" {
  description = "AKS Kubernetes version"
  type        = string
  default     = null
}

variable "node_count" {
  description = "AKS node count"
  type        = number
  default     = 1
}

variable "vm_size" {
  description = "AKS VM size"
  type        = string
  default     = "Standard_D2s_v3"
}

variable "tags" {
  description = "Azure resource tags"
  type        = map(string)
  default = {
    project     = "CloudCart"
    environment = "dev"
    managed_by  = "Terraform"
  }
}
