import express from 'express'; 
import cors from 'cors';

import { PrismaClient } from './generated/prisma/index.js';

const prisma = new PrismaClient()


const app = express();
app.use(cors()); // Adicione esta linha
app.use(express.json()); //garante que a gnte vai usar o json no body das requisicoes



//-------------------------------------------------------------------------------------------------------------------------//

//rota get para buscar um usuario pelo id

app.post('/usuarios', async (req, res) => {
    

  try {  
   const newUser = await prisma.user.create({
        data: {
            email: req.body.email,
            name: req.body.name,
            age: req.body.age
           
        }
        
    })
    return res.status(201).json(newUser) // Retorna o usuário CRIADO (com ID)
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({error: "Erro ao criar usuário, email pode já existir."})
    }
    
})



//criando o metodo put para atualizar o usuario



app.put('/usuarios/:id', async (req, res) => {
    console.log(req)
   
    
  try {  
   await prisma.user.update({
       
    where: {
        id:req.params.id //aqui estou passando o id do usuario que quero atualizar
    },
        //aqui estou passando os dados que quero atualizar
    data: {
            email: req.body.email,
            name: req.body.name,
            age: req.body.age 
           
        }
        
    })
    return res.status(201).json(req.body) //retorna o status 201 que é de sucesso na criação e uma mensagem
    } catch (error) {
        console.error(error.message)
    }
 
})




//-------------------------------------------------------------------------------------------------------------------------//


//rota de delete


app.delete('/usuarios/:id', async (req, res) => {
    
   
    
  try {  
    await prisma.user.delete({
        
        where: {
            id:req.params.id //aqui estou passando o id do usuario que quero atualizar
        }
    
    })


    return res.status(200).json({mensage :"user deletado com sucesso "}) //retorna o status 201 que é de sucesso na criação e uma mensagem
    } catch (error) {
        console.error(error.message)
    }
 
})



//-------------------------------------------------------------------------------------------------------------------------//


//rota get para buscar todos os usuarios


app.get('/usuarios', async (req, res) => {
    const { age, name, email } = req.query;

    try {
        // Monta dinamicamente o objeto de filtro
        const where = {
            name: name , 
            age: age ? age : undefined,
            email: email ? email : undefined,
        };

        // Remove campos undefined
        Object.keys(where).forEach(key => where[key] === undefined && delete where[key]);

        const users = await prisma.user.findMany({
            where 

        });

        return res.status(200).json(users);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Erro ao buscar usuários' });
    }
})

// Rota para salvar múltiplas transações (Histórico)
app.post('/transacoes', async (req, res) => {
    const { userId, transacoes } = req.body;
    console.log(`[POST /transacoes] Recebido pedido para user ${userId} com ${transacoes?.length} itens.`);

    if (!userId || !transacoes || !Array.isArray(transacoes)) {
        return res.status(400).json({ error: "Dados inválidos." });
    }

    try {
        // Prepara os dados convertendo Data String -> DateTime
        const transactionsData = transacoes.map(t => {
            // Converte "13/11/2025" para Date Object
            let dataGasto = new Date();
            if (t.Data && t.Data.includes('/')) {
                const parts = t.Data.split('/');
                if(parts.length === 3) {
                     // dd/mm/yyyy -> yyyy-mm-dd
                     const [dia, mes, ano] = parts;
                     dataGasto = new Date(`${ano}-${mes}-${dia}`); 
                }
            }

            return {
                userId: userId,
                description: t.Descrição,
                category: t.Categoria,
                amount: parseFloat(t.Valor),
                type: t.Tipo,
                date: dataGasto
            }
        });

        // Prisma CreateMany
        await prisma.transaction.createMany({
            data: transactionsData
        });
        
        console.log("[POST /transacoes] Sucesso ao salvar.");
        return res.status(201).json({ message: "Histórico salvo com sucesso!" });

    } catch (error) {
        console.error("Erro ao salvar transações:", error);
        return res.status(500).json({ error: "Erro interno ao salvar histórico." });
    }
});

// Rota para buscar histórico de um usuário
app.get('/transacoes/:userId', async (req, res) => {
    const { userId } = req.params;
    console.log(`[GET /transacoes] Buscando para user ${userId}`);
    try {
        const transactions = await prisma.transaction.findMany({
            where: { userId: userId },
            orderBy: { date: 'desc' }
        });
        console.log(`[GET /transacoes] Encontradas ${transactions.length} transações.`);
        return res.status(200).json(transactions);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Erro ao buscar histórico." });
    }
});

// Rota para APAGAR histórico de um usuário
app.delete('/transacoes/:userId', async (req, res) => {
    const { userId } = req.params;
    console.log(`[DELETE /transacoes] Apagando histórico do user ${userId}`);
    
    try {
        const result = await prisma.transaction.deleteMany({
            where: { userId: userId }
        });
        console.log(`[DELETE /transacoes] ${result.count} transações removidas.`);
        return res.status(200).json({ message: "Histórico apagado com sucesso.", count: result.count });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Erro ao apagar histórico." });
    }
});




//-------------------------------------------------------------------------------------------------------------------------//





//passo a porta que o servidor vai escutar
 
app.listen(3000)
console.log('Servidor rodando na porta 3000');

//para rodar o servidor, use o comando: node server.js
    

// na rota post crio o usuario e na rota get consigo pegar todos os usuarios que foram criados