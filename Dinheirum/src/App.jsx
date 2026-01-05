import { useState } from 'react'
import LandingPage from './components/LandingPage'
import AuthPage from './components/AuthPage'
import HomePage from './components/HomePage' // Nova importação

import './desing_css/main.css'

import ProfilePage from './components/ProfilePage'

function App() {
  /*
    Estado 'currentPage'
    Possíveis valores: 'landing' | 'auth' | 'home' | 'profile'
  */
  const [currentPage, setCurrentPage] = useState('landing')
  const [currentUser, setCurrentUser] = useState(null) // Armazena dados do usuário logado

  const handleStart = () => {
    setCurrentPage('auth')
  }

  // Função chamada quando o login/cadastro é bem sucedido
  const handleLogin = (userData) => {
    setCurrentUser(userData) // Salva o usuário
    setCurrentPage('home')
  }

  // Atualiza dados do usuário (vinda do Perfil)
  const handleUpdateUser = (updatedData) => {
    setCurrentUser(updatedData);
  }

  // Função para sair e voltar a tela inicial
  const handleLogout = () => {
    setCurrentUser(null)
    setCurrentPage('landing') // Ou 'auth', dependendo da preferência
  }

  const handleGoToProfile = () => {
    setCurrentPage('profile');
  }

  const handleBackToHome = () => {
    setCurrentPage('home');
  }

  return (
    <>
      {/* Roteamento simples via condicional */}
      {currentPage === 'landing' && (
        <LandingPage onStart={handleStart} />
      )}

      {currentPage === 'auth' && (
        <AuthPage onLogin={handleLogin} />
      )}

      {currentPage === 'home' && (
        <HomePage
          onLogout={handleLogout}
          currentUser={currentUser}
          onGoToProfile={handleGoToProfile}
        />
      )}

      {currentPage === 'profile' && (
        <ProfilePage
          onBack={handleBackToHome}
          currentUser={currentUser}
          onUpdateUser={handleUpdateUser}
        />
      )}
    </>
  )
}

export default App
