
resource "azurerm_resource_group" "cloudcart" {
  name     = var.resource_group_name
  location = var.location

  tags = var.tags
}

module "acr" {
  source = "../../modules/acr"

  acr_name            = var.acr_name
  resource_group_name = azurerm_resource_group.cloudcart.name
  location            = azurerm_resource_group.cloudcart.location
  acr_sku             = var.acr_sku

  tags = var.tags
}

module "aks" {
  source = "../../modules/aks"

  aks_name            = var.aks_name
  resource_group_name = azurerm_resource_group.cloudcart.name
  location            = azurerm_resource_group.cloudcart.location
  dns_prefix          = var.dns_prefix
  kubernetes_version  = var.kubernetes_version
  node_count          = var.node_count
  vm_size             = var.vm_size

  acr_id = module.acr.acr_id

  tags = var.tags
}
