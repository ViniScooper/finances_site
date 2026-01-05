
import { PrismaClient } from './generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
    // 1. Pega todas as transações
    const transactions = await prisma.transaction.findMany();

    if (transactions.length === 0) {
        console.log("Nenhuma transação no banco.");
        return;
    }

    // 2. Pega o primeiro userId que aparecer
    const targetId = transactions[0].userId;
    console.log(`ID com transações: ${targetId}`);

    // 3. Busca o usuário dono desse ID
    const user = await prisma.user.findUnique({
        where: { id: targetId }
    });

    if (user) {
        console.log(`\n>>> O DADOS ESTÃO SALVOS NA CONTA: ${user.email} <<<`);
    } else {
        console.log("Usuário não encontrado para esse ID (Orrfão?)");
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
