import React from 'react'
import { Route } from 'react-router-dom'
import Login from '../pages/auth/Login'
import Logout from '../pages/auth/Logout'

const authRoutes = {
  public: [
    <Route key="login" path="/login" element={<Login />} />,
    // Must stay public. Behind ProtectedRoute, logging out made the guard redirect with
    // from=/logout, so the next successful login went straight back to /logout.
    <Route key="logout" path="/logout" element={<Logout />} />
  ],
  protected: []
}

export default authRoutes
