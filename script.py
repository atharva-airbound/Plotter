# /// script
# dependencies = ["streamlit", "plotly", "pandas"]
# ///
import streamlit as st, pandas as pd, plotly.express as px
from io import StringIO

st.title("Quick Plotter")
text = st.text_area("Paste CSV/TSV")
if text.strip():
    df   = pd.read_csv(StringIO(text), sep=None, engine='python')
    kind = st.selectbox("Type", ["scatter","line","bar","histogram","box"])
    cols = list(df.columns)
    x, y = st.selectbox("X", cols), st.selectbox("Y", cols)
    st.plotly_chart(getattr(px, kind)(df, x=x, y=y))
