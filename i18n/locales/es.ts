import auth from '../../app/modules/auth/ui/auth.es'
import common from '../../app/modules/shared/ui/shared.es'
import users from '../../app/modules/users/ui/users.es'
import maps from '../../app/modules/maps/ui/maps.es'

export default {
  auth,
  ...common,
  ...users,
  ...maps
}
