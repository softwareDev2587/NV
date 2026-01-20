import auth from './auth.es'
import common from './common.es'
import users from './users.es'

export default {
  auth,
  ...common,
  ...users
}
