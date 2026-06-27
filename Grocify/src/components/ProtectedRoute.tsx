
import { Outlet } from 'react-router-dom'

const ProtectedRoute = () => {
    // oulet is used to render the child routes of this protected route.
  return (
    
   <Outlet/>  

  )
}

export default ProtectedRoute