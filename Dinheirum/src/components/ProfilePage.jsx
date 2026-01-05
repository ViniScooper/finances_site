import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend, LineChart, Line, CartesianGrid, Area, AreaChart } from 'recharts';
import '../desing_css/main.css';

const COLORS = ['#00C853', '#00E676', '#69F0AE', '#B9F6CA', '#0EA5E9', '#38BDF8', '#7DD3FC', '#F472B6', '#FB7185', '#F87171'];

const ProfilePage = ({ onBack, currentUser, onUpdateUser }) => {
    const [formData, setFormData] = useState({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        age: currentUser?.age || '',
        phone: currentUser?.phone || '',
    });

    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState('dados');

    const [availableMonths, setAvailableMonths] = useState([]);
    const [selectedMonth, setSelectedMonth] = useState('todos');

    useEffect(() => {
        if (currentUser?.id) {
            fetchHistory();
        }
    }, [currentUser]);

    const fetchHistory = async () => {
        if (!currentUser?.id) return;
        setLoading(true);

        try {
            const response = await fetch(`http://localhost:3000/transacoes/${currentUser.id}`);
            if (response.ok) {
                const data = await response.json();
                setTransactions(data);
                extractMonths(data);
            }
        } catch (error) {
            console.error("Erro de conexão ao buscar histórico:", error);
        } finally {
            setLoading(false);
        }
    };

    const extractMonths = (data) => {
        const monthsSet = new Set();
        data.forEach(t => {
            if (t.date) {
                const d = new Date(t.date);
                const m = d.getMonth() + 1;
                const y = d.getFullYear();
                const monthStr = `${m.toString().padStart(2, '0')}/${y}`;
                monthsSet.add(monthStr);
            }
        });

        const sorted = Array.from(monthsSet).sort((a, b) => {
            const [m1, y1] = a.split('/');
            const [m2, y2] = b.split('/');
            return new Date(y2, m2 - 1) - new Date(y1, m1 - 1);
        });

        setAvailableMonths(sorted);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await fetch(`http://localhost:3000/usuarios/${currentUser.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    age: formData.age
                })
            });

            if (response.ok) {
                alert("✅ Perfil atualizado com sucesso!");
                const updatedUser = { ...currentUser, ...formData };
                if (onUpdateUser) onUpdateUser(updatedUser);
            } else {
                alert("❌ Erro ao atualizar perfil.");
            }

        } catch (error) {
            console.error(error);
            alert("❌ Erro de conexão.");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteHistory = async () => {
        if (!confirm("⚠️ Tem certeza? Isso apagará TODAS as transações salvas permanentemente.")) {
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`http://localhost:3000/transacoes/${currentUser.id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                alert("✅ Histórico apagado com sucesso.");
                setTransactions([]);
                setAvailableMonths([]);
            } else {
                alert("❌ Erro ao apagar histórico.");
            }
        } catch (error) {
            console.error("Erro ao apagar:", error);
            alert("❌ Erro de conexão.");
        } finally {
            setLoading(false);
        }
    };

    const calculateSummary = () => {
        const summary = {};
        let total = 0;

        const filteredTransactions = transactions.filter(t => {
            if (selectedMonth === 'todos') return true;
            if (!t.date) return false;

            const d = new Date(t.date);
            const m = d.getMonth() + 1;
            const y = d.getFullYear();
            const monthStr = `${m.toString().padStart(2, '0')}/${y}`;
            return monthStr === selectedMonth;
        });

        filteredTransactions.forEach(t => {
            if (t.type === 'Despesa') {
                const cat = t.category || 'Outros';
                summary[cat] = (summary[cat] || 0) + Math.abs(t.amount);
                total += Math.abs(t.amount);
            }
        });

        const sorted = Object.entries(summary).sort((a, b) => b[1] - a[1]);
        return { sorted, total, filteredTransactions };
    };

    // Calcula evolução mensal de despesas
    const calculateMonthlyEvolution = () => {
        const monthlyData = {};

        transactions.forEach(t => {
            if (t.type === 'Despesa' && t.date) {
                const d = new Date(t.date);
                const monthKey = `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;

                if (!monthlyData[monthKey]) {
                    monthlyData[monthKey] = 0;
                }
                monthlyData[monthKey] += Math.abs(t.amount);
            }
        });

        const sortedMonths = Object.entries(monthlyData).sort((a, b) => {
            const [m1, y1] = a[0].split('/');
            const [m2, y2] = b[0].split('/');
            return new Date(y1, m1 - 1) - new Date(y2, m2 - 1);
        });

        return sortedMonths.map(([month, value]) => ({ month, value }));
    };

    // Calcula estatísticas gerais
    const calculateStats = () => {
        const { sorted, total, filteredTransactions } = calculateSummary();

        const numTransactions = filteredTransactions.length;
        const averageExpense = numTransactions > 0 ? total / numTransactions : 0;
        const biggestCategory = sorted.length > 0 ? sorted[0][0] : 'N/A';
        const biggestCategoryValue = sorted.length > 0 ? sorted[0][1] : 0;

        // Calcula número de meses com transações
        const monthsWithTransactions = new Set();
        transactions.forEach(t => {
            if (t.date && t.type === 'Despesa') {
                const d = new Date(t.date);
                const monthKey = `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
                monthsWithTransactions.add(monthKey);
            }
        });

        const monthlyAverage = monthsWithTransactions.size > 0
            ? transactions.reduce((sum, t) => t.type === 'Despesa' ? sum + Math.abs(t.amount) : sum, 0) / monthsWithTransactions.size
            : 0;

        return {
            numTransactions,
            averageExpense,
            biggestCategory,
            biggestCategoryValue,
            monthlyAverage,
            numMonths: monthsWithTransactions.size
        };
    };

    const { sorted: summaryList, total } = calculateSummary();
    const chartData = summaryList.map(([name, value]) => ({ name, value })).slice(0, 10);
    const pieChartData = summaryList.slice(0, 5).map(([name, value]) => ({ name, value }));
    const monthlyEvolution = calculateMonthlyEvolution();
    const stats = calculateStats();

    // Gera iniciais para avatar
    const getInitials = (name) => {
        if (!name) return '?';
        const parts = name.split(' ');
        if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
        return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            paddingBottom: '50px'
        }}>
            {/* Header Premium */}
            <header style={{
                background: 'linear-gradient(90deg, #1e293b 0%, #334155 100%)',
                padding: '20px 40px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '2px solid #00C853',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
            }}>
                <button
                    onClick={onBack}
                    style={{
                        background: 'transparent',
                        border: '2px solid #00C853',
                        color: '#00C853',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        padding: '10px 20px',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        transition: 'all 0.3s',
                    }}
                    onMouseOver={(e) => {
                        e.target.style.background = '#00C853';
                        e.target.style.color = 'white';
                    }}
                    onMouseOut={(e) => {
                        e.target.style.background = 'transparent';
                        e.target.style.color = '#00C853';
                    }}
                >
                    ← Voltar
                </button>
                <div style={{
                    fontSize: '1.8rem',
                    fontWeight: 'bold',
                    background: 'linear-gradient(90deg, #00C853, #4ade80)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                }}>
                    Meu Perfil
                </div>
                <div style={{ width: '100px' }}></div>
            </header>

            <div style={{ maxWidth: '1200px', margin: '40px auto', padding: '0 20px' }}>

                {/* Card de Avatar e Informações Básicas */}
                <div style={{
                    background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                    borderRadius: '20px',
                    padding: '40px',
                    marginBottom: '30px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '30px',
                    border: '1px solid #475569'
                }}>
                    {/* Avatar */}
                    <div style={{
                        width: '120px',
                        height: '120px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #00C853, #4ade80)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '3rem',
                        fontWeight: 'bold',
                        color: 'white',
                        boxShadow: '0 8px 24px rgba(0, 200, 83, 0.4)',
                        border: '4px solid #0f172a'
                    }}>
                        {getInitials(formData.name)}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1 }}>
                        <h2 style={{ margin: '0 0 10px 0', fontSize: '2rem', color: 'white' }}>
                            {formData.name || 'Usuário'}
                        </h2>
                        <p style={{ margin: '5px 0', color: '#94a3b8', fontSize: '1.1rem' }}>
                            📧 {formData.email}
                        </p>
                        <p style={{ margin: '5px 0', color: '#94a3b8', fontSize: '1.1rem' }}>
                            🎂 {formData.age} anos {formData.phone && `• 📱 ${formData.phone}`}
                        </p>
                    </div>

                    {/* Badge de Transações */}
                    <div style={{
                        background: 'rgba(0, 200, 83, 0.1)',
                        border: '2px solid #00C853',
                        borderRadius: '12px',
                        padding: '20px 30px',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#00C853' }}>
                            {transactions.length}
                        </div>
                        <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                            Transações Salvas
                        </div>
                    </div>
                </div>

                {/* Navegação de Abas Moderna */}
                <div style={{
                    display: 'flex',
                    gap: '15px',
                    marginBottom: '30px',
                    background: '#1e293b',
                    padding: '10px',
                    borderRadius: '12px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.3)'
                }}>
                    <button
                        onClick={() => setTab('dados')}
                        style={{
                            flex: 1,
                            background: tab === 'dados' ? 'linear-gradient(135deg, #00C853, #4ade80)' : 'transparent',
                            border: 'none',
                            color: tab === 'dados' ? 'white' : '#94a3b8',
                            fontWeight: 'bold',
                            fontSize: '1.1rem',
                            cursor: 'pointer',
                            padding: '15px',
                            borderRadius: '8px',
                            transition: 'all 0.3s',
                            boxShadow: tab === 'dados' ? '0 4px 12px rgba(0, 200, 83, 0.4)' : 'none'
                        }}
                    >
                        👤 Dados Pessoais
                    </button>
                    <button
                        onClick={() => setTab('financeiro')}
                        style={{
                            flex: 1,
                            background: tab === 'financeiro' ? 'linear-gradient(135deg, #00C853, #4ade80)' : 'transparent',
                            border: 'none',
                            color: tab === 'financeiro' ? 'white' : '#94a3b8',
                            fontWeight: 'bold',
                            fontSize: '1.1rem',
                            cursor: 'pointer',
                            padding: '15px',
                            borderRadius: '8px',
                            transition: 'all 0.3s',
                            boxShadow: tab === 'financeiro' ? '0 4px 12px rgba(0, 200, 83, 0.4)' : 'none'
                        }}
                    >
                        💰 Histórico Financeiro
                    </button>
                </div>

                {/* Conteúdo das Abas */}
                {tab === 'dados' ? (
                    <div style={{
                        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                        borderRadius: '20px',
                        padding: '40px',
                        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                        border: '1px solid #475569'
                    }}>
                        <h3 style={{
                            color: 'white',
                            marginBottom: '30px',
                            fontSize: '1.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            ✏️ Editar Informações Pessoais
                        </h3>

                        <form onSubmit={handleSaveProfile}>
                            <div className="form-group" style={{ marginBottom: '25px' }}>
                                <label style={{ color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                                    Nome Completo
                                </label>
                                <input
                                    name="name"
                                    type="text"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '15px',
                                        borderRadius: '10px',
                                        border: '2px solid #475569',
                                        background: '#0f172a',
                                        color: 'white',
                                        fontSize: '1rem',
                                        transition: 'all 0.3s'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#00C853'}
                                    onBlur={(e) => e.target.style.borderColor = '#475569'}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '25px' }}>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                                        Idade
                                    </label>
                                    <input
                                        name="age"
                                        type="number"
                                        value={formData.age}
                                        onChange={handleInputChange}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '15px',
                                            borderRadius: '10px',
                                            border: '2px solid #475569',
                                            background: '#0f172a',
                                            color: 'white',
                                            fontSize: '1rem'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = '#00C853'}
                                        onBlur={(e) => e.target.style.borderColor = '#475569'}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                                        Telefone
                                    </label>
                                    <input
                                        name="phone"
                                        type="tel"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        placeholder="(XX) 99999-9999"
                                        style={{
                                            width: '100%',
                                            padding: '15px',
                                            borderRadius: '10px',
                                            border: '2px solid #475569',
                                            background: '#0f172a',
                                            color: 'white',
                                            fontSize: '1rem'
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = '#00C853'}
                                        onBlur={(e) => e.target.style.borderColor = '#475569'}
                                    />
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: '30px' }}>
                                <label style={{ color: '#94a3b8', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                                    Email
                                </label>
                                <input
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '15px',
                                        borderRadius: '10px',
                                        border: '2px solid #475569',
                                        background: '#0f172a',
                                        color: 'white',
                                        fontSize: '1rem'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#00C853'}
                                    onBlur={(e) => e.target.style.borderColor = '#475569'}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '18px',
                                    background: loading ? '#475569' : 'linear-gradient(135deg, #00C853, #4ade80)',
                                    border: 'none',
                                    borderRadius: '12px',
                                    color: 'white',
                                    fontSize: '1.1rem',
                                    fontWeight: 'bold',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    boxShadow: '0 4px 16px rgba(0, 200, 83, 0.4)',
                                    transition: 'all 0.3s'
                                }}
                                onMouseOver={(e) => !loading && (e.target.style.transform = 'translateY(-2px)')}
                                onMouseOut={(e) => !loading && (e.target.style.transform = 'translateY(0)')}
                            >
                                {loading ? '⏳ Salvando...' : '💾 Salvar Alterações'}
                            </button>
                        </form>
                    </div>
                ) : (
                    <div>
                        {transactions.length === 0 ? (
                            <div style={{
                                background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                                borderRadius: '20px',
                                padding: '60px',
                                textAlign: 'center',
                                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                border: '1px solid #475569'
                            }}>
                                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>📊</div>
                                <h3 style={{ color: 'white', marginBottom: '10px' }}>Nenhuma transação salva</h3>
                                <p style={{ color: '#94a3b8', marginBottom: '30px' }}>
                                    Faça a análise de um extrato na Home e clique em "Salvar".
                                </p>
                                <button
                                    onClick={fetchHistory}
                                    style={{
                                        padding: '12px 30px',
                                        background: 'linear-gradient(135deg, #00C853, #4ade80)',
                                        border: 'none',
                                        borderRadius: '10px',
                                        color: 'white',
                                        fontWeight: 'bold',
                                        cursor: 'pointer',
                                        fontSize: '1rem'
                                    }}
                                >
                                    🔄 Atualizar Lista
                                </button>
                            </div>
                        ) : (
                            <>
                                {/* Seletor de Mês */}
                                <div style={{
                                    marginBottom: '30px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: '#1e293b',
                                    padding: '20px',
                                    borderRadius: '12px',
                                    boxShadow: '0 4px 16px rgba(0,0,0,0.3)'
                                }}>
                                    <h3 style={{ color: 'white', margin: 0 }}>📅 Filtrar por Período</h3>
                                    <select
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(e.target.value)}
                                        style={{
                                            padding: '12px 20px',
                                            borderRadius: '8px',
                                            background: '#0f172a',
                                            color: 'white',
                                            border: '2px solid #475569',
                                            fontSize: '1rem',
                                            fontWeight: 'bold',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <option value="todos">Todos os Meses</option>
                                        {availableMonths.map(m => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Cards de Estatísticas */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                    gap: '20px',
                                    marginBottom: '30px'
                                }}>
                                    {/* Card Total */}
                                    <div style={{
                                        background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                                        borderRadius: '16px',
                                        padding: '25px',
                                        boxShadow: '0 8px 24px rgba(239, 68, 68, 0.3)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        transition: 'transform 0.3s'
                                    }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>💸</div>
                                        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '8px' }}>
                                            Total em {selectedMonth === 'todos' ? 'Todo Período' : selectedMonth}
                                        </div>
                                        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'white' }}>
                                            {total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                    </div>

                                    {/* Card Média por Transação */}
                                    <div style={{
                                        background: 'linear-gradient(135deg, #0EA5E9, #0284c7)',
                                        borderRadius: '16px',
                                        padding: '25px',
                                        boxShadow: '0 8px 24px rgba(14, 165, 233, 0.3)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        transition: 'transform 0.3s'
                                    }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📊</div>
                                        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '8px' }}>
                                            Média por Transação
                                        </div>
                                        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'white' }}>
                                            {stats.averageExpense.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                    </div>

                                    {/* Card Maior Categoria */}
                                    <div style={{
                                        background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
                                        borderRadius: '16px',
                                        padding: '25px',
                                        boxShadow: '0 8px 24px rgba(139, 92, 246, 0.3)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        transition: 'transform 0.3s'
                                    }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🏆</div>
                                        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '8px' }}>
                                            Maior Categoria
                                        </div>
                                        <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: 'white', marginBottom: '5px' }}>
                                            {stats.biggestCategory}
                                        </div>
                                        <div style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.8)' }}>
                                            {stats.biggestCategoryValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                    </div>

                                    {/* Card Média Mensal */}
                                    <div style={{
                                        background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                        borderRadius: '16px',
                                        padding: '25px',
                                        boxShadow: '0 8px 24px rgba(245, 158, 11, 0.3)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        transition: 'transform 0.3s'
                                    }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📅</div>
                                        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginBottom: '8px' }}>
                                            Média Mensal ({stats.numMonths} meses)
                                        </div>
                                        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'white' }}>
                                            {stats.monthlyAverage.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                    </div>
                                </div>

                                {/* Grid de Gráficos */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
                                    gap: '30px',
                                    marginBottom: '30px'
                                }}>
                                    {/* Gráfico de Barras */}
                                    {chartData.length > 0 && (
                                        <div style={{
                                            background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                                            borderRadius: '20px',
                                            padding: '30px',
                                            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                            border: '1px solid #475569'
                                        }}>
                                            <h3 style={{ textAlign: 'center', marginBottom: '30px', color: '#fff', fontSize: '1.5rem' }}>
                                                📊 Distribuição de Gastos
                                            </h3>
                                            <ResponsiveContainer width="100%" height={350}>
                                                <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                                    <XAxis type="number" hide />
                                                    <YAxis dataKey="name" type="category" width={120} tick={{ fill: '#fff', fontSize: '13px' }} />
                                                    <RechartsTooltip
                                                        contentStyle={{
                                                            backgroundColor: '#0f172a',
                                                            border: '2px solid #00C853',
                                                            color: '#fff',
                                                            borderRadius: '8px',
                                                            fontWeight: 'bold'
                                                        }}
                                                        cursor={{ fill: 'rgba(0, 200, 83, 0.1)' }}
                                                    />
                                                    <Bar dataKey="value" fill="#00C853" radius={[0, 8, 8, 0]}>
                                                        {chartData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                        ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}

                                    {/* Gráfico de Pizza */}
                                    {pieChartData.length > 0 && (
                                        <div style={{
                                            background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                                            borderRadius: '20px',
                                            padding: '30px',
                                            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                            border: '1px solid #475569'
                                        }}>
                                            <h3 style={{ textAlign: 'center', marginBottom: '30px', color: '#fff', fontSize: '1.5rem' }}>
                                                🥧 Top 5 Categorias
                                            </h3>
                                            <ResponsiveContainer width="100%" height={350}>
                                                <PieChart>
                                                    <Pie
                                                        data={pieChartData}
                                                        cx="50%"
                                                        cy="50%"
                                                        labelLine={false}
                                                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                        outerRadius={100}
                                                        fill="#8884d8"
                                                        dataKey="value"
                                                    >
                                                        {pieChartData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                        ))}
                                                    </Pie>
                                                    <RechartsTooltip
                                                        contentStyle={{
                                                            backgroundColor: '#0f172a',
                                                            border: '2px solid #00C853',
                                                            color: '#fff',
                                                            borderRadius: '8px',
                                                            fontWeight: 'bold'
                                                        }}
                                                    />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </div>

                                {/* Gráfico de Evolução Mensal */}
                                {monthlyEvolution.length > 1 && (
                                    <div style={{
                                        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                                        borderRadius: '20px',
                                        padding: '30px',
                                        marginBottom: '30px',
                                        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                        border: '1px solid #475569'
                                    }}>
                                        <h3 style={{ textAlign: 'center', marginBottom: '30px', color: '#fff', fontSize: '1.5rem' }}>
                                            📈 Evolução Mensal de Despesas
                                        </h3>
                                        <ResponsiveContainer width="100%" height={300}>
                                            <AreaChart data={monthlyEvolution} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                                <defs>
                                                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#00C853" stopOpacity={0.8} />
                                                        <stop offset="95%" stopColor="#00C853" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                                                <XAxis
                                                    dataKey="month"
                                                    tick={{ fill: '#94a3b8', fontSize: '12px' }}
                                                    angle={-45}
                                                    textAnchor="end"
                                                    height={80}
                                                />
                                                <YAxis tick={{ fill: '#94a3b8', fontSize: '12px' }} />
                                                <RechartsTooltip
                                                    contentStyle={{
                                                        backgroundColor: '#0f172a',
                                                        border: '2px solid #00C853',
                                                        color: '#fff',
                                                        borderRadius: '8px',
                                                        fontWeight: 'bold'
                                                    }}
                                                    formatter={(value) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                />
                                                <Area
                                                    type="monotone"
                                                    dataKey="value"
                                                    stroke="#00C853"
                                                    strokeWidth={3}
                                                    fillOpacity={1}
                                                    fill="url(#colorValue)"
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                                {/* Lista de Detalhes */}
                                <div style={{
                                    background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                                    borderRadius: '20px',
                                    padding: '30px',
                                    marginBottom: '30px',
                                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                    border: '1px solid #475569'
                                }}>
                                    <h3 style={{ color: 'white', marginBottom: '25px', fontSize: '1.5rem' }}>
                                        📝 Detalhes por Categoria
                                    </h3>
                                    <div>
                                        {summaryList.map(([cat, val], index) => (
                                            <div key={cat} style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '20px',
                                                marginBottom: '15px',
                                                background: '#0f172a',
                                                borderRadius: '12px',
                                                border: '2px solid #475569',
                                                transition: 'all 0.3s'
                                            }}
                                                onMouseOver={(e) => {
                                                    e.currentTarget.style.borderColor = COLORS[index % COLORS.length];
                                                    e.currentTarget.style.transform = 'translateX(5px)';
                                                }}
                                                onMouseOut={(e) => {
                                                    e.currentTarget.style.borderColor = '#475569';
                                                    e.currentTarget.style.transform = 'translateX(0)';
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                                    <div style={{
                                                        width: '16px',
                                                        height: '16px',
                                                        borderRadius: '50%',
                                                        background: COLORS[index % COLORS.length],
                                                        boxShadow: `0 0 12px ${COLORS[index % COLORS.length]}`
                                                    }}></div>
                                                    <span style={{ color: 'white', fontSize: '1.1rem', fontWeight: '500' }}>{cat}</span>
                                                </div>
                                                <strong style={{
                                                    color: COLORS[index % COLORS.length],
                                                    fontSize: '1.2rem',
                                                    fontWeight: 'bold'
                                                }}>
                                                    {val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Botão de Deletar */}
                                <div style={{ textAlign: 'center', marginTop: '40px' }}>
                                    <button
                                        onClick={handleDeleteHistory}
                                        style={{
                                            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                                            color: 'white',
                                            border: 'none',
                                            padding: '18px 40px',
                                            borderRadius: '12px',
                                            cursor: 'pointer',
                                            fontWeight: 'bold',
                                            fontSize: '1.1rem',
                                            boxShadow: '0 4px 16px rgba(239, 68, 68, 0.4)',
                                            transition: 'all 0.3s'
                                        }}
                                        onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                                        onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                                    >
                                        🗑️ Apagar Todo o Histórico
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}

            </div>
        </div>
    );
};

export default ProfilePage;
