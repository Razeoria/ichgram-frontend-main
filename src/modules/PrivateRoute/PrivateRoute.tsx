import { useSelector } from 'react-redux'
import { Outlet, Navigate } from 'react-router-dom'

import type { RootState } from '../../redux/store'
import { selectAuthUser, selectToken } from '../../redux/auth/auth-selectors'

const PrivateRoute = () => {
  const user = useSelector(selectAuthUser)
  const token = useSelector(selectToken)
  const loading = useSelector((s: RootState) => s.auth.loading)

  if (!user && token && loading) return <p>Loading...</p>
  if (!user && !token) return <Navigate to="/" replace />

  return <Outlet />
}

export default PrivateRoute
