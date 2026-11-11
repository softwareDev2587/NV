import auth from '../../app/modules/auth/ui/auth.es'
import common from '../../app/modules/shared/ui/shared.es'
import users from '../../app/modules/users/ui/users.es'
import maps from '../../app/modules/maps/ui/maps.es'
import clients from '../../app/modules/clients/ui/clients.es'
import ai from '../../app/modules/ai/ui/ai.es'
import commercialManagement from '../../app/modules/commercial-management/ui/commercialManagement.es'
import products from '../../app/modules/products/ui/products.es'
import claims from '../../app/modules/claims/ui/claims.es'
import budgets from '../../app/modules/budgets/ui/budgets.es'
import recommender from '../../app/modules/recommender/ui/recommender.es'

export default {
  auth,
  ...common,
  ...users,
  ...maps,
  ...clients,
  ...ai,
  ...commercialManagement,
  ...products,
  ...claims,
  ...budgets,
  ...recommender
}
