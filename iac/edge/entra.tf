# Entra SPA redirect URIs — owned by edge (public FE URL lifecycle).
# Includes: localhost (dev), AFD/custom domain, public ACA ingress, public App Service.
# Platform azuread_application must NOT manage single_page_application block
# when manage_entra_spa_redirects=true (see iac/TF/modules/security).

resource "azuread_application_redirect_uris" "spa" {
  # Own SPA URIs whenever enabled — includes localhost defaults even before FD is on.
  # Requires platform remote state app_application_id (applications/{id}).
  count = var.manage_entra_spa_redirects && length(local.app_application_id) > 0 ? 1 : 0

  application_id = local.app_application_id
  type           = "SPA"
  redirect_uris  = local.spa_redirect_uris_effective
}
