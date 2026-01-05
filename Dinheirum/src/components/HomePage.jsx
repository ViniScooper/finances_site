import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import '../desing_css/main.css';

const COLORS = ['#00C853', '#00E676', '#69F0AE', '#B9F6CA', '#0EA5E9', '#38BDF8', '#7DD3FC', '#F472B6', '#FB7185', '#F87171'];

const HomePage = ({ onLogout, currentUser, onGoToProfile }) => {
    const [files, setFiles] = useState([]); // Agora aceita múltiplos arquivos
    const [loading, setLoading] = useState(false);

    // Estado principal dos dados brutos (todas as transações de todos os meses)
    const [allTransactions, setAllTransactions] = useState(null);

    // Estados de Filtro
    const [availableMonths, setAvailableMonths] = useState([]);
    const [selectedMonth, setSelectedMonth] = useState('');

    // Dados filtrados para exibição
    const [filteredData, setFilteredData] = useState(null);

    const [fileType, setFileType] = useState('csv');
    const [saving, setSaving] = useState(false);

    // Função para lidar com a seleção de múltiplos arquivos
    const handleFileChange = (e) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };

    // Função para enviar os arquivos para o backend Python
    const handleUpload = async () => {
        if (files.length === 0) {
            alert("Por favor, selecione pelo menos um arquivo.");
            return;
        }

        setLoading(true);
        setAllTransactions(null); // Limpa anterior
        setFilteredData(null);

        const formData = new FormData();
        files.forEach(file => {
            formData.append('files', file);
        });

        try {
            const response = await fetch('http://localhost:8000/analisar-extrato', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error("Falha na comunicação com o servidor de análise.");
            }

            const data = await response.json();

            if (data.error) {
                alert(`Erro na análise: ${data.error}`);
            } else {
                // Sucesso! Processa os dados recebidos para o Frontend
                processAnalysisResult(data.transacoes);
            }

        } catch (error) {
            console.error(error);
            alert("Erro ao enviar arquivos. Verifique se o Backend Python está rodando.");
        } finally {
            setLoading(false);
        }
    };

    // Processa os dados brutos vindos do Python
    const processAnalysisResult = (transactions) => {
        setAllTransactions(transactions);

        // 1. Extrair Meses Disponíveis (ex: "11/2025")
        const monthsSet = new Set();
        transactions.forEach(t => {
            if (t.Data && t.Data.includes('/')) {
                const parts = t.Data.split('/');
                if (parts.length === 3) {
                    // Formato MM/YYYY
                    monthsSet.add(`${parts[1]}/${parts[2]}`);
                }
            }
        });

        // Ordenar meses (mais recente primeiro)
        const sortedMonths = Array.from(monthsSet).sort((a, b) => {
            const [m1, y1] = a.split('/');
            const [m2, y2] = b.split('/');
            return new Date(y2, m2 - 1) - new Date(y1, m1 - 1);
        });

        setAvailableMonths(sortedMonths);

        // Seleciona o mês mais recente por padrão
        if (sortedMonths.length > 0) {
            setSelectedMonth(sortedMonths[0]);
            filterDataByMonth(transactions, sortedMonths[0]);
        } else {
            // Se não conseguiu extrair meses, mostra tudo
            setSelectedMonth('todos');
            filterDataByMonth(transactions, 'todos');
        }
    };

    // Filtra visualização quando o usuário muda o dropdown
    const handleMonthChange = (e) => {
        const month = e.target.value;
        setSelectedMonth(month);
        filterDataByMonth(allTransactions, month);
    };

    const filterDataByMonth = (transactions, month) => {
        let filtered = transactions;

        if (month !== 'todos') {
            filtered = transactions.filter(t => t.Data.endsWith(month));
        }

        // Calcular Resumo por Categoria para o Gráfico
        const summary = {};
        let total = 0;
        filtered.forEach(t => {
            const cat = t.Categoria || 'Outros';
            // Usa valor absoluto já calculado pelo backend ou calcula
            const val = t["Valor Absoluto"] || Math.abs(t.Valor);
            summary[cat] = (summary[cat] || 0) + val;
            total += val;
        });

        // Transforma em array para o Recharts
        const chartData = Object.entries(summary)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value) // Maior gasto primeiro
            .slice(0, 10); // Top 10

        setFilteredData({
            list: filtered,
            chartData: chartData,
            total: total
        });
    };

    // Nova função para salvar no banco
    const handleSaveHistory = async () => {
        if (!currentUser || !currentUser.id) {
            alert("Erro: Usuário não identificado. Faça login novamente.");
            return;
        }
        if (!allTransactions || allTransactions.length === 0) {
            alert("Nenhuma transação para salvar.");
            return;
        }

        setSaving(true);
        try {
            const response = await fetch('http://localhost:3000/transacoes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: currentUser.id,
                    transacoes: allTransactions // Salva TUDO, não só o mês filtrado
                })
            });

            if (response.ok) {
                alert("Histórico salvo com sucesso! 💾");
            } else {
                alert("Erro ao salvar histórico.");
            }
        } catch (error) {
            console.error(error);
            alert("Erro de conexão com o backend.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="home-wrapper">

            {/* 1. Cabeçalho (Fixo) */}
            <header className="main-header">
                <div className="logo-text">Dinheirum 💸</div>
                <div style={{ display: 'flex', gap: '15px' }}>
                    <button className="btn-secondary" style={{ padding: '5px 15px', fontSize: '0.9rem' }} onClick={onGoToProfile}>Meu Perfil 👤</button>
                    <button className="btn-logout" onClick={onLogout}>Sair</button>
                </div>
            </header>

            <div className="home-container">

                {/* 2. Bloco Principal (Upload Múltiplo) */}
                <section className="hero-section">
                    <h1>Descubra para onde seu dinheiro está indo</h1>
                    <p className="subtitle">
                        Envie múltiplos extratos (CSV, Excel, PDF) e veja a análise mensal automática.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>

                        {/* Seletor de Tipo de Arquivo */}
                        <div style={{ display: 'flex', gap: '20px', background: '#1e293b', padding: '5px', borderRadius: '8px' }}>
                            <label style={{ cursor: 'pointer', padding: '10px 20px', borderRadius: '6px', background: fileType === 'csv' ? '#00C853' : 'transparent', fontWeight: fileType === 'csv' ? 'bold' : 'normal' }}>
                                <input
                                    type="radio"
                                    name="fileType"
                                    value="csv"
                                    checked={fileType === 'csv'}
                                    onChange={() => setFileType('csv')}
                                    style={{ display: 'none' }}
                                />
                                📊 CSV / Excel
                            </label>
                            <label style={{ cursor: 'pointer', padding: '10px 20px', borderRadius: '6px', background: fileType === 'pdf' ? '#00C853' : 'transparent', fontWeight: fileType === 'pdf' ? 'bold' : 'normal' }}>
                                <input
                                    type="radio"
                                    name="fileType"
                                    value="pdf"
                                    checked={fileType === 'pdf'}
                                    onChange={() => setFileType('pdf')}
                                    style={{ display: 'none' }}
                                />
                                📄 PDF
                            </label>
                        </div>

                        {/* Input de arquivo múltiplo */}
                        <input
                            type="file"
                            multiple // Permite múltiplos arquivos
                            accept={fileType === 'csv' ? ".csv, .xlsx" : ".pdf"}
                            onChange={handleFileChange}
                            style={{ padding: '10px', border: '1px solid #475569', borderRadius: '8px', background: '#0f172a', color: 'white', width: '100%', maxWidth: '300px' }}
                        />
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                            {files.length > 0 ? `${files.length} arquivo(s) selecionado(s)` : "Nenhum arquivo selecionado"}
                        </span>

                        <button
                            className="btn-primary btn-large"
                            onClick={handleUpload}
                            disabled={loading}
                            style={{ opacity: loading ? 0.7 : 1, cursor: loading ? 'wait' : 'pointer' }}
                        >
                            {loading ? 'Analisando...' : 'Analisar Extratos'}
                        </button>
                    </div>
                </section>

                {/* 3. Área de Visualização (Dashboard) */}
                {filteredData ? (
                    <section className="results-section" style={{ animation: 'fadeIn 0.5s', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>

                        {/* Filtro de Mês */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', background: '#1e293b', padding: '15px', borderRadius: '12px' }}>
                            <h2 style={{ margin: 0, fontSize: '1.5rem' }}>📅 Dashboard Financeiro</h2>

                            <select
                                value={selectedMonth}
                                onChange={handleMonthChange}
                                style={{ padding: '10px', borderRadius: '8px', background: '#0f172a', color: 'white', border: '1px solid #475569', fontSize: '1rem' }}
                            >
                                {availableMonths.map(m => (
                                    <option key={m} value={m}>{m}</option>
                                ))}
                                <option value="todos">Todos os Meses</option>
                            </select>
                        </div>

                        {/* Total do Mês */}
                        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                            <span style={{ color: '#94a3b8', fontSize: '1.2rem' }}>Total de Despesas em {selectedMonth === 'todos' ? 'Todo o Período' : selectedMonth}</span>
                            <div style={{ fontSize: '3rem', fontWeight: 'bold', color: '#f87171' }}>
                                {filteredData.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginBottom: '50px' }}>

                            {/* Gráfico de Barras */}
                            <div style={{ background: '#1e293b', padding: '20px', borderRadius: '16px', minHeight: '400px' }}>
                                <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>Top Gastos por Categoria</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={filteredData.chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" width={100} tick={{ fill: '#fff', fontSize: '12px' }} />
                                        <RechartsTooltip
                                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                                            cursor={{ fill: 'transparent' }}
                                        />
                                        <Bar dataKey="value" fill="#00C853" radius={[0, 4, 4, 0]}>
                                            {filteredData.chartData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Detalhes (Lista) */}
                            <div className="result-info" style={{ textAlign: 'left', maxHeight: '400px', overflowY: 'auto' }}>
                                <h3 style={{ color: '#4ade80', marginBottom: '15px' }}>Detalhamento</h3>
                                <ul className="features-list">
                                    {filteredData.chartData.map((item, index) => (
                                        <li key={index} style={{ justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: COLORS[index % COLORS.length] }}></div>
                                                <span>{item.name}</span>
                                            </div>
                                            <strong style={{ color: 'white' }}>
                                                {item.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </strong>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div style={{ marginTop: '40px', display: 'flex', gap: '20px', justifyContent: 'center' }}>
                            <button
                                className="btn-primary"
                                onClick={() => { setFilteredData(null); setAllTransactions(null); setFiles([]); }}
                                style={{ maxWidth: '200px' }}
                            >
                                Nova Análise
                            </button>

                            <button
                                className="btn-secondary"
                                onClick={handleSaveHistory}
                                disabled={saving}
                                style={{ maxWidth: '200px', background: '#0f172a', border: '1px solid #4ade80', color: '#4ade80', cursor: 'pointer' }}
                            >
                                {saving ? "Salvando..." : "💾 Salvar Tudo no Histórico"}
                            </button>
                        </div>
                    </section>
                ) : (
                    /* Placeholder original */
                    !loading && (
                        <section className="steps-section">
                            <div className="step-card">
                                <div className="step-icon">1️⃣</div>
                                <h3>Selecione múltiplos arquivos</h3>
                                <p>de diferentes meses ou bancos</p>
                            </div>
                            <div className="step-card">
                                <div className="step-icon">2️⃣</div>
                                <h3>Análise Unificada</h3>
                                <p>junte tudo em um único relatório</p>
                            </div>
                            <div className="step-card">
                                <div className="step-icon">3️⃣</div>
                                <h3>Filtre por Mês</h3>
                                <p>navegue no tempo pelos seus gastos</p>
                            </div>
                        </section>
                    )
                )}

                {/* Footer */}
                <footer className="security-footer">
                    <p>🔒 Seus dados não são compartilhados. O Dinheirum não acessa sua conta bancária.</p>
                </footer>

            </div>
        </div>
    );
};

export default HomePage;
