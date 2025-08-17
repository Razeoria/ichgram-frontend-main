import { useSelector } from 'react-redux'
import { selectAuthUser } from '../../redux/auth/auth-selectors'

const useLogin = (): boolean => {
  const currentUser = useSelector(selectAuthUser)
  return !!currentUser
}

export default useLogin

