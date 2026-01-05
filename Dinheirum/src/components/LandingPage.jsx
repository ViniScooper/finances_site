/*
  Componente LandingPage.jsx
  
  Esta é a página inicial da aplicação "Dinheirum".
  Seu objetivo é apresentar o produto de forma clara e passar confiança ao usuário.
  
  Pontos chaves abordados:
  1. O que é o sistema.
  2. Garantia de segurança (não acessa banco).
  3. Garantia de privacidade (não compartilha dados).
*/

import React from 'react';
/* Importando os estilos da nossa pasta dedicada de design */
import '../desing_css/main.css';

const LandingPage = ({ onStart }) => {
  return (
    // O container centraliza e dá o estilo de "cartão" ao conteúdo
    <div className="container">
      
      {/* Título Principal com gradiente definido no CSS */}
      <h1>Dinheirum</h1>
      
      {/* Subtítulo explicando o propósito */}
      <p style={{ fontSize: '1.2rem', color: '#cbd5e1' }}>
        A maneira mais simples e segura de organizar suas finanças.
      </p>

      {/* Lista de diferenciais (Segurança e Privacidade) */}
      <ul className="features-list">
        
        {/* Item 1: O que faz (Controle) */}
        <li>
          <span className="icon">📊</span>
          <span>Gestão financeira completa e manual.</span>
        </li>

        {/* Item 2: Segurança (Não acessa banco) */}
        <li>
          <span className="icon">🛡️</span>
          <span>
            <strong>Sem acesso bancário.</strong> Nós nunca pedimos suas senhas de banco.
          </span>
        </li>

        {/* Item 3: Privacidade (Não compartilha dados) */}
        <li>
          <span className="icon">🔒</span>
          <span>
            <strong>Privacidade total.</strong> Seus dados são seus e não são compartilhados.
          </span>
        </li>
      </ul>

      {/* 
        Botão de Ação (Call to Action) 
        Ao clicar, chama a função 'onStart' que foi passada como propriedade (prop)
        pelo componente pai (App.jsx) para trocar de tela.
      */}
      <button className="btn-primary" onClick={onStart}>
        Começar agora
      </button>

      <div className="footer-text">
        <p>Simples. Seguro. Grátis.</p>
      </div>
    </div>
  );
};

export default LandingPage;
