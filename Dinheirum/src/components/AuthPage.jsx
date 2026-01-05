/*
  Componente AuthPage.jsx
  
  Esta tela cuida do Cadastro e Login do usuário.
  Focamos em segurança básica e consentimento explícito (Termos e Privacidade).
*/

import React, { useState } from 'react';
import '../desing_css/main.css';

const AuthPage = ({ onLogin }) => {
    /*
      Estados (useState) para armazenar os dados do formulário.
      isLogin: define se estamos na tela de Login ou Cadastro.
    */
    const [isLogin, setIsLogin] = useState(false); // Começa no Cadastro por padrão

    // Dados Cadastrais
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [phone, setPhone] = useState('');

    // Dados de Acesso
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Estados para os checkboxes obrigatórios (apenas Cadastro)
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

    // Função chamada ao tentar enviar o formulário
    const handleSubmit = async (e) => {
        e.preventDefault(); // Evita que a página recarregue

        // Validação comum (Email e Senha são necessários em ambos)
        if (!email || !password) {
            alert("Por favor, preencha email e senha.");
            return;
        }

        try {
            // LÓGICA DE CADASTRO
            if (!isLogin) {
                // Validação de campos extras
                if (!name || !age || !phone) {
                    alert("Por favor, preencha todos os dados pessoais.");
                    return;
                }
                if (!acceptedTerms || !acceptedPrivacy) {
                    alert("Por favor, aceite os Termos e Privacidade.");
                    return;
                }

                // Chamada API para Criar Usuário
                const response = await fetch('http://localhost:3000/usuarios', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: email,
                        name: name,
                        age: age, // O backend espera String, conforme visto no schema
                        // Nota: Phone e Password não estão no schema atual do backend, 
                        // então não estamos enviando para evitar erro, ou precisaríamos atualizar o backend.
                    }),
                });

                if (response.status === 201) {
                    const newUser = await response.json(); // Backend retorna o usuário criado
                    alert("Conta criada com sucesso!");
                    onLogin(newUser); // Avança para a Home passando o user
                } else {
                    const errorData = await response.json();
                    alert(`Erro ao cadastrar: ${errorData.error || 'Tente novamente.'}`);
                }
            }
            // LÓGICA DE LOGIN
            else {
                // Como o backend atual não tem endpoint de /login com senha,
                // vamos verificar se o usuário existe pelo email.
                // Isso é uma medida provisória para conectar com a API Existente.

                const response = await fetch(`http://localhost:3000/usuarios?email=${email}`);
                const users = await response.json();

                if (response.ok && users.length > 0) {
                    // Usuário encontrado
                    onLogin(users[0]); // Passa o primeiro usuário encontrado
                } else {
                    alert("Usuário não encontrado ou email incorreto.");
                }
            }
        } catch (error) {
            console.error("Erro na requisição:", error);
            alert("Erro ao conectar com o servidor. Verifique se o backend está rodando.");
        }
    };

    return (
        <div className="container">
            {/* Título dinâmico */}
            <h1>{isLogin ? 'Bem-vindo de volta' : 'Crie sua conta'}</h1>
            <p>{isLogin ? 'Acesse sua conta para continuar.' : 'Preencha seus dados para começar.'}</p>

            {/* Início do Formulário */}
            <form onSubmit={handleSubmit}>

                {/* Campos Pessoais (Apenas no Cadastro) */}
                {!isLogin && (
                    <>
                        {/* Nome */}
                        <div className="form-group">
                            <label htmlFor="name">Nome Completo</label>
                            <input
                                type="text"
                                id="name"
                                className="form-control"
                                placeholder="Seu nome"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        {/* Agrupando Idade e Telefone para economizar espaço visual */}
                        <div style={{ display: 'flex', gap: '15px' }}>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label htmlFor="age">Idade</label>
                                <input
                                    type="number"
                                    id="age"
                                    className="form-control"
                                    placeholder="anos"
                                    value={age}
                                    onChange={(e) => setAge(e.target.value)}
                                />
                            </div>
                            <div className="form-group" style={{ flex: 2 }}>
                                <label htmlFor="phone">Telefone</label>
                                <input
                                    type="tel"
                                    id="phone"
                                    className="form-control"
                                    placeholder="(99) 99999-9999"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </div>
                        </div>
                    </>
                )}

                {/* Campo de Email */}
                <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input
                        type="email"
                        id="email"
                        className="form-control"
                        placeholder="seu@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                {/* Campo de Senha */}
                <div className="form-group">
                    <label htmlFor="password">Senha</label>
                    <input
                        type="password"
                        id="password"
                        className="form-control"
                        placeholder="Sua senha secreta"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                {/* 
                  Área de Conselhos Legais (Checkboxes Obrigatórios) 
                  Só aparece se NÃO for login (!isLogin)
                */}
                {!isLogin && (
                    <div className="checkbox-group">
                        <label className="checkbox-item">
                            <input
                                type="checkbox"
                                checked={acceptedTerms}
                                onChange={(e) => setAcceptedTerms(e.target.checked)}
                            />
                            ✅ Aceito os Termos de Uso
                        </label>

                        <label className="checkbox-item">
                            <input
                                type="checkbox"
                                checked={acceptedPrivacy}
                                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                            />
                            ✅ Aceito a Política de Privacidade
                        </label>
                    </div>
                )}

                {/* Botão de Envio com texto dinâmico */}
                <button type="submit" className="btn-primary">
                    {isLogin ? 'Entrar' : 'Cadastrar'}
                </button>

            </form>

            {/* Rodapé para alternar entre Login e Cadastro */}
            <div className="footer-text">
                {isLogin ? (
                    <p>Não tem conta? <button className="link" onClick={() => setIsLogin(false)} style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', textDecoration: 'underline' }}>Crie uma agora</button></p>
                ) : (
                    <p>Já tem conta? <button className="link" onClick={() => setIsLogin(true)} style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', textDecoration: 'underline' }}>Faça Login</button></p>
                )}
            </div>
        </div>
    );
};

export default AuthPage;
