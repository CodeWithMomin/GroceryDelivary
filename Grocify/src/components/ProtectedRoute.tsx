
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Loading from './Loading'

const ProtectedRoute = () => {
    // oulet is used to render the child routes of this protected route.
    const {user,loading}=useAuth()
    if(loading) return <Loading/>
    if (!user) return <Navigate to='/login' replace/>
  return (
    
   <Outlet/>  

  )
}

export default ProtectedRoute