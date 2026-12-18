"""
generate_sopimukset.py
Lukee sopimuslistaus.xlsx (välilehti Sopimukset) ja generoi docs/sopimus_data.js
Ajo: python generate_sopimukset.py
"""
import os, json, re
import pandas as pd

EXCEL_POLKU = "sopimuslistaus.xlsx"
OUTPUT_POLKU = os.path.join("docs", "sopimus_data.js")

OPER_NIMET = {  # Excelin lyhyet nimet -> yhtenäiset nimet
    "nobina": "Nobina Finland",
    "koiviston auto": "Koiviston Auto",
    "pohjolan liikenne": "Pohjolan Liikenne",
    "pohjolan kaupunkiliikenne": "Pohjolan Liikenne",
    "tammelundin liikenne": "Tammelundin Liikenne",
    "tammelund": "Tammelundin Liikenne",
    "nurmijärven linja": "Nurmijärven Linja",
    "harri vuolle": "Taksikuljetus Harri Vuolle",
    "taksikuljetus harri vuolle": "Taksikuljetus Harri Vuolle",
    "korsisaari": "Korsisaari",
    "v-s bussipalvelut": "V-S Bussipalvelut",
}
OPER_VARIT = {
    "Nobina Finland": "#00a650", "Koiviston Auto": "#ff6600",
    "Pohjolan Liikenne": "#7b2d8b", "Tammelundin Liikenne": "#0071bc",
    "Taksikuljetus Harri Vuolle": "#94a3b8", "Korsisaari": "#64748b",
    "V-S Bussipalvelut": "#475569", "Nurmijärven Linja": "#334155",
}

def oper(v):
    s = str(v).strip()
    return OPER_NIMET.get(s.lower(), s)

def vuosi(s):
    m = re.search(r"(\d{4})\s*$", str(s)); return int(m.group(1)) if m else None

def linjat(v):
    if isinstance(v, float):
        v = f"{v:g}"
    return str(v).strip()

def num(v):
    if pd.isna(v): return 0
    f = float(v); return int(f) if f == int(f) else f

def main():
    if not os.path.exists(EXCEL_POLKU):
        print(f"❌ Tiedostoa ei löydy: {EXCEL_POLKU}")
        return
    df = pd.read_excel(EXCEL_POLKU, sheet_name="Sopimukset", skiprows=4, header=0)
    df = df[pd.to_numeric(df["kohde_id"], errors="coerce").notna()].copy()
    sop = []
    for _, r in df.iterrows():
        alueet = [a.strip() for a in str(r["liikennointialue"]).split(",") if a.strip()]
        sop.append({
            "id": int(r["kohde_id"]), "kierros": str(r["kilpailukierros_id"]),
            "operaattori": oper(r["operaattori"]),
            "alku": str(r["sopimus_alku"]), "alku_vuosi": vuosi(r["sopimus_alku"]),
            "loppu": str(r["sopimus_loppu"]), "loppu_vuosi": vuosi(r["sopimus_loppu"]),
            "optiovuosia": num(r["optiovuosia"]), "optiovuosia_jaljella": num(r["optiovuosia_jaljella"]),
            "alue": ", ".join(alueet), "alueet": alueet, "linjat": linjat(r["linjat"]),
            "arvo_eur": num(r["sopimusarvo_vuosi_eur"]), "indeksi": str(r["indeksi"]).strip(),
            "busseja": num(r["busseja_yht"]), "diesel": num(r["diesel_kpl"]), "sahko": num(r["sahko_kpl"]),
            "mkm": num(r["mkm_vuosi"]), "runkolinja": ("ei" if pd.isna(r["runkolinja"]) else str(r["runkolinja"]).strip()),
        })
    data = {
        "sopimukset": sop,
        "operaattorit": sorted({s["operaattori"] for s in sop}),
        "alueet": sorted({a for s in sop for a in s["alueet"]}),
        "vuodet_loppu": sorted({s["loppu_vuosi"] for s in sop}),
        "vuodet_alku": sorted({s["alku_vuosi"] for s in sop}),
        "oper_varit": OPER_VARIT,
        "yht_busseja": sum(s["busseja"] for s in sop),
        "yht_sahko": sum(s["sahko"] for s in sop),
        "yht_arvo": sum(s["arvo_eur"] for s in sop),
    }
    os.makedirs("docs", exist_ok=True)
    with open(OUTPUT_POLKU, "w", encoding="utf-8") as f:
        f.write("// Generoitu – älä muokkaa käsin\nconst SOPIMUKSET = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n")
    print(f"✅ {len(sop)} sopimusta -> {OUTPUT_POLKU}")

if __name__ == "__main__":
    main()
