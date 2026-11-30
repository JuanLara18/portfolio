"""Synthetic data for Kestrel Bank, the fictional bank of the Neo4j course.

Standard library only. Deterministic: the same seed gives the same CSVs.

    python generate.py <output_dir>

Planted patterns, so every post has something real to find:
  * a fraud ring: customers sharing devices and one address, with circular transfers
  * duplicate customer records (name variants sharing phone and email) for entity resolution
  * a beneficial ownership chain from a politically exposed person to an account
  * a dense node: the treasury account that pays every salary
  * risk rating history (versioned customer state)
"""

import csv
import hashlib
import random
import sys
import unicodedata
from datetime import date, datetime, timedelta
from pathlib import Path

SEED = 42
N_PERSONS = 1800
N_COMPANIES = 200
N_TRANSFERS = 30000
START = date(2024, 1, 1)
END = date(2026, 10, 31)

FIRST = ["Ana", "Andrés", "Camila", "Carlos", "Daniela", "David", "Elena", "Felipe",
         "Gabriela", "Hernán", "Isabel", "Javier", "Laura", "Luis", "María", "Mateo",
         "Natalia", "Óscar", "Paula", "Ricardo", "Sara", "Sebastián", "Valentina", "Tomás"]
LAST = ["Gómez", "Rodríguez", "Martínez", "López", "Ramírez", "Torres", "Díaz", "Moreno",
        "Rojas", "Vargas", "Castro", "Ortiz", "Herrera", "Medina", "Suárez", "Peña",
        "Navarro", "Cárdenas", "Salazar", "Ríos"]
COMPANY_WORDS = ["Andina", "Pacífico", "Horizonte", "Cumbre", "Delta", "Ceiba", "Nevado",
                 "Sabana", "Litoral", "Altiplano", "Meseta", "Bahía"]
COMPANY_KINDS = ["Logística", "Comercial", "Agro", "Textiles", "Ingeniería", "Servicios",
                 "Importaciones", "Holdings"]
CITIES = ["Bogotá", "Medellín", "Cali", "Barranquilla", "Bucaramanga", "Cartagena"]
CHANNELS = ["app", "web", "branch", "atm"]

PRODUCTS = [
    ("P01", "Savings Account", "deposits"),
    ("P02", "Checking Account", "deposits"),
    ("P03", "Term Deposit", "deposits"),
    ("P04", "Payroll Account", "deposits"),
    ("P05", "Credit Card", "cards"),
    ("P06", "Personal Loan", "lending"),
    ("P07", "Mortgage", "lending"),
    ("P08", "Business Credit Line", "lending"),
    ("P09", "Investment Fund", "investments"),
]

DOCUMENTS = [
    ("D01", "Term deposit opening procedure", "procedure", "Deposits", [
        "To open a term deposit the customer must hold an active savings or checking account at Kestrel Bank. The minimum amount is one million pesos and the term runs from 30 to 720 days.",
        "The advisor verifies identity, records the source of funds when the amount exceeds the reporting threshold, and confirms the rate shown in the product sheet on the day of opening.",
        "Early withdrawal of a term deposit is not allowed. At maturity the deposit renews automatically for the same term unless the customer instructs otherwise.",
    ]),
    ("D02", "Transfer limits policy", "policy", "Payments", [
        "Daily transfer limits depend on the channel. The app and web channels allow up to ten million pesos a day to enrolled accounts; branch transfers have no channel limit but require identity checks.",
        "Transfers to a newly enrolled account are held for two hours. A customer can raise the daily limit temporarily through the app after a second factor confirmation.",
    ]),
    ("D03", "Know your customer policy", "policy", "Compliance", [
        "Every customer is identified before the first product is opened. For companies, the bank identifies every beneficial owner holding twenty five percent or more, directly or through other companies.",
        "Politically exposed persons and their close associates receive enhanced due diligence, senior approval, and a yearly review of the source of wealth.",
        "Customer risk is rated low, medium or high. The rating is reviewed when ownership, activity or country exposure changes, and every change keeps its history.",
    ]),
    ("D04", "Fraud reporting procedure", "procedure", "Fraud", [
        "When an analyst suspects a fraud ring, the case is opened with every linked customer, device and address, and the accounts involved are flagged for review.",
        "Signals of a ring include several customers sharing devices or addresses, accounts opened within days of each other, and money moving in a cycle among them.",
    ]),
    ("D05", "Credit card product sheet", "product_sheet", "Cards", [
        "The credit card has no annual fee during the first year. Purchases can be split into installments from one to thirty six months.",
        "The card can be locked and unlocked from the app. Lost or stolen cards are replaced within five business days.",
    ]),
    ("D06", "Mortgage product sheet", "product_sheet", "Lending", [
        "Mortgages finance up to seventy percent of the property value for terms between five and twenty years, at a fixed or inflation indexed rate.",
        "Applicants need a payroll account or proof of income for the last six months. Prepayment is allowed at any time without penalty.",
    ]),
]

# Words in a chunk that link it to a product node (lexical graph to domain graph).
PRODUCT_TERMS = {
    "term deposit": "P03", "savings": "P01", "checking": "P02", "payroll": "P04",
    "credit card": "P05", "card": "P05", "mortgage": "P07", "loan": "P06",
}

EMBED_DIM = 16


def strip_accents(text):
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")


def toy_embedding(text):
    """Deterministic bag of hashed words, L2 normalised. Good enough to exercise vector
    indexes and the SEARCH clause; not a semantic model."""
    vec = [0.0] * EMBED_DIM
    for word in strip_accents(text.lower()).split():
        word = word.strip(".,;:")
        if len(word) < 4:
            continue
        h = int(hashlib.sha1(word.encode()).hexdigest(), 16)
        vec[h % EMBED_DIM] += 1.0 if (h >> 8) % 2 else -1.0
    norm = sum(v * v for v in vec) ** 0.5 or 1.0
    return [round(v / norm, 6) for v in vec]


def rand_date(rng, start=START, end=END):
    return start + timedelta(days=rng.randrange((end - start).days + 1))


def rand_datetime(rng, start=START, end=END):
    d = rand_date(rng, start, end)
    return datetime(d.year, d.month, d.day, rng.randrange(6, 23), rng.randrange(60), rng.randrange(60))


def write(path, header, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    print(f"{path.name}: {len(rows)} rows")


def main(out):
    rng = random.Random(SEED)
    out.mkdir(parents=True, exist_ok=True)

    branches = [(f"B{i:02d}", city) for i, city in enumerate(CITIES, 1)]
    employees = []
    for i in range(1, 41):
        branch = branches[(i - 1) % len(branches)][0]
        role = "branch_manager" if i <= len(branches) else "relationship_manager"
        manager = "" if role == "branch_manager" else f"E{((i - 1) % len(branches)) + 1:03d}"
        employees.append((f"E{i:03d}", f"{rng.choice(FIRST)} {rng.choice(LAST)}", role, branch, manager))
    rms = [e[0] for e in employees if e[2] == "relationship_manager"]

    customers, contacts, devices = [], [], []
    for i in range(1, N_PERSONS + 1):
        cid = f"C{i:05d}"
        name = f"{rng.choice(FIRST)} {rng.choice(LAST)} {rng.choice(LAST)}"
        segment = rng.choices(["retail", "private"], [0.95, 0.05])[0]
        risk = rng.choices(["low", "medium", "high"], [0.8, 0.17, 0.03])[0]
        created = rand_date(rng, START, date(2026, 6, 30))
        customers.append([cid, "Person", name, segment, risk, "false", "CO", created.isoformat(), rng.choice(rms)])
        contacts.append((cid, "phone", f"+57 3{rng.randrange(10**8, 10**9)}"))
        contacts.append((cid, "email", f"{strip_accents(name.split()[0]).lower()}.{i}@example.com"))
        contacts.append((cid, "address", f"Calle {rng.randrange(1, 200)} # {rng.randrange(1, 99)}-{rng.randrange(1, 99)}, {rng.choice(CITIES)}"))
        for _ in range(rng.choice([1, 1, 2])):
            devices.append((cid, f"DEV{rng.randrange(10**7, 10**8)}", rand_date(rng).isoformat()))

    for j in range(1, N_COMPANIES + 1):
        cid = f"C{N_PERSONS + j:05d}"
        name = f"{rng.choice(COMPANY_WORDS)} {rng.choice(COMPANY_KINDS)} S.A.S."
        segment = rng.choices(["sme", "corporate"], [0.8, 0.2])[0]
        risk = rng.choices(["low", "medium", "high"], [0.7, 0.25, 0.05])[0]
        customers.append([cid, "Company", name, segment, risk, "false", "CO", rand_date(rng, START, date(2026, 6, 30)).isoformat(), rng.choice(rms)])
        contacts.append((cid, "email", f"contacto{j}@example.com"))
    persons = [c[0] for c in customers if c[1] == "Person"]
    companies = [c[0] for c in customers if c[1] == "Company"]

    # Ownership: each company has one to three owners (persons or other companies).
    ownership = []
    for comp in companies:
        k = rng.choice([1, 2, 2, 3])
        shares = [rng.random() for _ in range(k)]
        total = sum(shares)
        owners = rng.sample(persons, k)
        if rng.random() < 0.15:
            owners[0] = rng.choice([c for c in companies if c != comp])
        for owner, s in zip(owners, shares):
            ownership.append((owner, comp, round(s / total, 2)))

    # Planted: beneficial ownership chain from a politically exposed person.
    pep = persons[7]
    customers[7][5] = "true"
    customers[7][4] = "high"
    holding, opco = companies[0], companies[1]
    ownership = [o for o in ownership if o[1] not in (holding, opco)]
    ownership += [(pep, holding, 0.6), (persons[8], holding, 0.4), (holding, opco, 0.7), (persons[9], opco, 0.3)]

    # Accounts.
    accounts = []
    acc_by_customer = {}
    n = 0
    for c in customers:
        cid, kind = c[0], c[1]
        options = ["P01", "P02", "P04", "P05", "P06", "P07", "P09"] if kind == "Person" else ["P02", "P08", "P03"]
        for pid in rng.sample(options, rng.choice([1, 1, 2, 2, 3])):
            n += 1
            aid = f"A{n:06d}"
            opened = max(date.fromisoformat(c[7]), rand_date(rng))
            status = rng.choices(["active", "closed", "blocked"], [0.92, 0.07, 0.01])[0]
            accounts.append((aid, cid, pid, opened.isoformat(), status, "COP"))
            acc_by_customer.setdefault(cid, []).append(aid)
    treasury = "A900000"
    accounts.append((treasury, companies[2], "P02", START.isoformat(), "active", "COP"))

    # Transfers: background noise plus monthly payroll from the treasury account (dense node).
    active = [a[0] for a in accounts if a[4] == "active" and a[0] != treasury]
    transfers = []
    for t in range(1, N_TRANSFERS + 1):
        a, b = rng.sample(active, 2)
        amount = round(rng.lognormvariate(12, 1.2), 0)
        transfers.append((f"T{t:07d}", a, b, amount, "COP", rand_datetime(rng).isoformat(), rng.choice(CHANNELS)))
    payroll_accounts = rng.sample(active, 1500)
    t = N_TRANSFERS
    month = date(2025, 1, 1)
    while month <= date(2026, 10, 1):
        for acc in payroll_accounts:
            t += 1
            transfers.append((f"T{t:07d}", treasury, acc, float(rng.randrange(2, 12) * 1_000_000), "COP",
                              datetime(month.year, month.month, 28, 9, 0, 0).isoformat(), "web"))
        month = date(month.year + (month.month // 12), month.month % 12 + 1, 1)

    # Planted: fraud ring. Six recent customers share two devices and one address and move money in a cycle.
    ring = persons[100:106]
    shared_devices = ["DEV00000001", "DEV00000002"]
    ring_accounts = []
    for k, cid in enumerate(ring):
        customers[100 + k][7] = date(2026, 9, 1 + k).isoformat()
        contacts[:] = [x for x in contacts if not (x[0] == cid and x[1] == "address")]
        contacts.append((cid, "address", "Carrera 45 # 12-30, Cali"))
        devices.append((cid, shared_devices[k % 2], date(2026, 9, 2 + k).isoformat()))
        n += 1
        aid = f"A{n:06d}"
        accounts.append((aid, cid, "P01", date(2026, 9, 2 + k).isoformat(), "active", "COP"))
        ring_accounts.append(aid)
    for rnd in range(4):
        for k, aid in enumerate(ring_accounts):
            t += 1
            nxt = ring_accounts[(k + 1) % len(ring_accounts)]
            transfers.append((f"T{t:07d}", aid, nxt, 9_500_000.0 - rnd * 10_000, "COP",
                              datetime(2026, 10, 5 + rnd, 10, k, 0).isoformat(), "app"))

    # Planted: large transfers into the operating company at the end of the ownership chain.
    opco_acc = acc_by_customer[opco][0]
    for k in range(5):
        t += 1
        transfers.append((f"T{t:07d}", rng.choice(active), opco_acc, 480_000_000.0, "COP",
                          datetime(2026, 8, 10 + k, 15, 0, 0).isoformat(), "branch"))

    # Planted: duplicate records. A second record with an unaccented name variant sharing phone and email.
    dup_rows = []
    for k in range(15):
        src = customers[300 + k]
        cid = f"C{N_PERSONS + N_COMPANIES + k + 1:05d}"
        variant = strip_accents(src[2]).rsplit(" ", 1)[0]
        dup_rows.append([cid, "Person", variant, src[3], src[4], "false", "CO", rand_date(rng).isoformat(), rng.choice(rms)])
        for c in contacts:
            if c[0] == src[0] and c[1] in ("phone", "email"):
                contacts.append((cid, c[1], c[2]))
    customers += dup_rows

    # Risk rating history: a few customers changed rating over time.
    risk_history = []
    for c in rng.sample(customers[:N_PERSONS], 120):
        start = date.fromisoformat(c[7])
        if (END - start).days < 2:
            continue
        mid = rand_date(rng, start + timedelta(days=1), END)
        first = rng.choice(["low", "medium"])
        risk_history.append((c[0], first, start.isoformat(), mid.isoformat()))
        risk_history.append((c[0], c[4], mid.isoformat(), ""))

    # Documents and chunks with toy embeddings and product mentions.
    docs, chunks = [], []
    for doc_id, title, kind, owner, texts in DOCUMENTS:
        docs.append((doc_id, title, kind, owner))
        for seq, text in enumerate(texts, 1):
            low = text.lower()
            mentions = sorted({pid for term, pid in PRODUCT_TERMS.items() if term in low})
            chunks.append((f"{doc_id}-{seq}", doc_id, seq, text, ";".join(mentions),
                           ";".join(str(v) for v in toy_embedding(text))))

    write(out / "branches.csv", ["branchId", "city"], branches)
    write(out / "employees.csv", ["employeeId", "name", "role", "branchId", "managerId"], employees)
    write(out / "customers.csv", ["customerId", "kind", "name", "segment", "riskRating", "pep", "country", "createdAt", "rmId"], customers)
    write(out / "contacts.csv", ["customerId", "kind", "value"], contacts)
    write(out / "devices.csv", ["customerId", "deviceId", "firstSeen"], devices)
    write(out / "ownership.csv", ["ownerId", "companyId", "share"], ownership)
    write(out / "products.csv", ["productId", "name", "family"], PRODUCTS)
    write(out / "accounts.csv", ["accountId", "customerId", "productId", "openedAt", "status", "currency"], accounts)
    write(out / "transfers.csv", ["txId", "fromAccount", "toAccount", "amount", "currency", "at", "channel"], transfers)
    write(out / "risk_history.csv", ["customerId", "riskRating", "validFrom", "validTo"], risk_history)
    write(out / "documents.csv", ["docId", "title", "kind", "owner"], docs)
    write(out / "chunks.csv", ["chunkId", "docId", "seq", "text", "mentions", "embedding"], chunks)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python generate.py <output_dir>")
    main(Path(sys.argv[1]))
