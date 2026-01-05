from fastapi import FastAPI, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware # Importante para conectar com o Frontend
import pandas as pd
import matplotlib.pyplot as plt
import os
import uuid

app = FastAPI()

# Configuração de CORS (Permite que seu Frontend React acesse este Backend Python)
origins = [
    "http://localhost:5173", # Vite
    "http://localhost:3000", # Outra porta comum
    "*"                      # Apenas para desenvolvimento (libera geral)
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_FOLDER = "uploads"
REPORT_FOLDER = "reports"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(REPORT_FOLDER, exist_ok=True)

# Servir arquivos estáticos (para mostrar a imagem no frontend)
app.mount("/download", StaticFiles(directory=REPORT_FOLDER), name="download")

from typing import List

@app.post("/analisar-extrato")
async def analisar_extrato(files: List[UploadFile] = File(...)):
    try:
        combined_df = pd.DataFrame()
        
        # Loop para processar cada arquivo enviado
        for file in files:
            # Salvar arquivo temporariamente
            filename = f"{uuid.uuid4()}_{file.filename}"
            file_path = os.path.join(UPLOAD_FOLDER, filename)
            
            with open(file_path, "wb") as f:
                f.write(await file.read())
            
            # --- LÓGICA DE LEITURA (SIMILAR AO ANTERIOR, MAS ADAPTADA PARA LOOP) ---
            df = None
            
            if file.filename.lower().endswith(".pdf"):
                import pdfplumber
                dados_pdf = []
                with pdfplumber.open(file_path) as pdf:
                    for page in pdf.pages:
                        tables = page.extract_tables()
                        for table in tables:
                            for row in table:
                                if any(row):
                                    dados_pdf.append(row)
                if dados_pdf:
                    header = dados_pdf[0]
                    data = dados_pdf[1:]
                    header = [str(h).strip() if h else f"col_{i}" for i, h in enumerate(header)]
                    df = pd.DataFrame(data, columns=header)

            elif file.filename.lower().endswith(".csv"):
                encodings = ['utf-8', 'latin-1', 'cp1252']
                separators = [',', ';', '\t']
                for enc in encodings:
                    for sep in separators:
                        try:
                            temp_df = pd.read_csv(file_path, encoding=enc, sep=sep)
                            if temp_df.shape[1] > 1:
                                df = temp_df
                                break
                        except:
                            continue
                    if df is not None: break
            
            elif file.filename.lower().endswith(".xlsx"):
                df = pd.read_excel(file_path)

            # Se conseguiu ler o arquivo, processa as colunas e junta
            if df is not None:
                # 1. Normalização de Colunas
                df.columns = [str(c).strip() for c in df.columns]
                mapa_colunas = {
                    'amount': 'Valor', 'valor': 'Valor',
                    'category': 'Categoria', 'categoria': 'Categoria',
                    'descrição': 'Descrição', 'descricao': 'Descrição', 'description': 'Descrição',
                    'histórico': 'Descrição', 'historico': 'Descrição',
                    'lançamentos': 'Descrição', 'lancamentos': 'Descrição',
                    'data': 'Data', 'date': 'Data',
                }
                novos_nomes = {}
                for col in df.columns:
                    col_lower = col.lower()
                    for chave, valor in mapa_colunas.items():
                        if chave in col_lower:
                            novos_nomes[col] = valor
                            break
                df.rename(columns=novos_nomes, inplace=True)
                
                # Garante colunas mínimas
                if "Categoria" not in df.columns and "Descrição" in df.columns:
                     df["Categoria"] = df["Descrição"]
                
                # Se tem pelo menos Valor e Categoria (ou Descrição), adiciona ao montante
                if "Valor" in df.columns and "Categoria" in df.columns:
                    combined_df = pd.concat([combined_df, df], ignore_index=True)
        
        # --- PROCESSAMENTO DO DATAFRAME COMBINADO ---
        if combined_df.empty:
             return {"error": "Nenhum arquivo válido ou com dados legíveis foi enviado."}

        df = combined_df # Atalho

        # Garante que Categoria seja string
        df["Categoria"] = df["Categoria"].fillna("Outros").astype(str)

        # Tratamento de DATA
        if "Data" in df.columns:
            import datetime
            ano_atual = datetime.datetime.now().year
            def tratar_data(d):
                d = str(d).strip()
                try:
                    # Se tiver / e for curto (ex: 12/05), adiciona o ano
                    if len(d) <= 5 and "/" in d:
                         # Tenta inverter se parecer necessário ou assume dia/mes
                         return f"{d}/{ano_atual}"
                    return d
                except:
                    return d
            df["Data"] = df["Data"].apply(tratar_data)
        else:
            import datetime
            df["Data"] = datetime.datetime.now().strftime("%d/%m/%Y")

        # === CATEGORIZAÇÃO AUTOMÁTICA INTELIGENTE (Mesma lógica) ===
        def classificar_transacao(descricao):
            desc = str(descricao).lower()
            if any(x in desc for x in ['ifood', 'rappi', 'uber eats', 'rest', 'burger', 'pizza', 'mcdonalds', 'bk ', 'padaria', 'mercado', 'atacad', 'assai', 'pão de açúcar', 'carrefour', 'extra', 'zaffari', 'acougao', 'açougue', 'cacau show', 'chocolate', 'minuto pa']): return 'Alimentação 🍔'
            if any(x in desc for x in ['uber', '99', '99pop', 'posto', 'ipiranga', 'shell', 'br ', 'estacionamento', 'sem parar', 'veloe', 'b12']): return 'Transporte 🚗'
            if any(x in desc for x in ['amazon', 'magalu', 'mercado livre', 'shopee', 'shein', 'lojas', 'zara', 'nike', 'cea', 'c&a', 'roupa', 'vestuario', 'presente', 'creative']): return 'Compras 🛍️'
            if any(x in desc for x in ['netflix', 'spotify', 'youtube', 'hbo', 'disney', 'cinema', 'ingresso', 'steam', 'playstation', 'xbox', 'maverick', 'bar ', 'cerveja', 'casa forte']): return 'Lazer 🎬'
            if any(x in desc for x in ['farma', 'droga', 'raia', 'nissei', 'pacheco', 'medico', 'consult', 'hosp']): return 'Saúde 💊'
            if any(x in desc for x in ['luz', 'energia', 'agua', 'sanepar', 'sabesp', 'copel', 'internet', 'claro', 'vivo', 'tim', 'oi', 'cond', 'aluguel']): return 'Casa 🏠'
            if any(x in desc for x in ['educac', 'escola', 'faculdade', 'curso', 'udemy', 'alura', 'aiua']): return 'Educação 📚'
            if any(x in desc for x in ['anuidade', 'tarifa', 'iof', 'juros', 'banco', 'transferência', 'transf', 'pagar.me']): return 'Transferências/Bancos 💸'
            if 'bytedance' in desc: return 'Outros'
            return 'Outros' 

        if "Data" in df.columns:
             if "Descrição" not in df.columns:
                 df["Descrição"] = df["Categoria"]
             df["Categoria"] = df["Descrição"].apply(classificar_transacao)
        
        # Filtro de Saldo
        termos_ignorar = ["SALDO ANTERIOR", "S A L D O", "RESGATE", "APLICACAO", "SALDO DO DIA"]
        df = df[~df["Descrição"].str.upper().str.contains('|'.join(termos_ignorar), na=False)]

        # Limpeza Numérica
        if df["Valor"].dtype == object:
             df["Valor"] = df["Valor"].astype(str).str.replace('R$', '', regex=False).str.replace('.', '', regex=False).str.replace(',', '.', regex=False)
             df["Valor"] = df["Valor"].str.strip()
             df["Valor"] = pd.to_numeric(df["Valor"], errors='coerce')
        
        df = df.dropna(subset=["Valor"])
        df = df[df["Valor"] != 0]

        # Definição de Tipo
        df["Tipo"] = df["Valor"].apply(lambda x: "Despesa" if x < 0 else "Receita")
        df_despesas = df[df["Tipo"] == "Despesa"].copy()
        if df_despesas.empty: df_despesas = df.copy()
        df_despesas["Valor Absoluto"] = df_despesas["Valor"].abs() 

        # Ordenação por Data (Tentativa)
        # Convertendo para datetime real para ordenar, depois string
        try:
            df_despesas['Data_Obj'] = pd.to_datetime(df_despesas['Data'], dayfirst=True, errors='coerce')
            df_despesas = df_despesas.sort_values(by='Data_Obj', ascending=False)
            # Atualiza coluna Data para formato padrão bonito
            df_despesas['Data'] = df_despesas['Data_Obj'].dt.strftime('%d/%m/%Y')
        except:
            pass # Se falhar a conversão de data, mantém ordem original

        # Prepara lista de transações
        transacoes = df_despesas[["Data", "Descrição", "Categoria", "Valor", "Tipo", "Valor Absoluto"]].fillna("").to_dict(orient="records")

        # Não salvamos mais gráfico estático Python, pois o front fará dinâmico.
        # Mas mantemos cálculo de resumo total para facilidade inicial
        resumo_total = df_despesas.groupby("Categoria")["Valor Absoluto"].sum().to_dict()

        return {
            "message": "Análise multi-arquivos concluída!",
            "resumo": resumo_total,
            "transacoes": transacoes
        }

    except Exception as e:
        import traceback
        traceback.print_exc() 
        return {"error": f"Erro interno ao processar: {str(e)}"}
