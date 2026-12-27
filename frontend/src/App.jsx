import { useCallback, useMemo, useState } from "react";
import {
  createAccount,
  deleteAccount,
  getAccounts,
  getPassbook,
  payInstallment,
} from "./api.js";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const shortDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const today = () => {
  const local = new Date();
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
};

function accountOf(item) {
  return item?.rdAccount || {};
}

function customerOf(item) {
  return item?.customer || accountOf(item).customer || {};
}

function nameInitials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : shortDate.format(date);
}

function statusFor(account) {
  return account.status || "ACTIVE";
}

function App() {
  const [credentials, setCredentials] = useState(null);
  const [loginError, setLoginError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [passbooks, setPassbooks] = useState({});
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadDashboard = useCallback(async (auth) => {
    setLoading(true);
    setActionError("");
    try {
      const nextAccounts = await getAccounts(auth);
      const results = await Promise.all(
        nextAccounts.map(async (item) => {
          const id = accountOf(item).rdId;
          if (!id) return [null, null];
          return [id, await getPassbook(id, auth)];
        }),
      );
      setAccounts(nextAccounts);
      setPassbooks(Object.fromEntries(results.filter(([id]) => id)));
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");
    setLoading(true);
    const auth = { username: username.trim(), password };
    try {
      await loadDashboard(auth);
      setCredentials(auth);
      setPassword("");
    } catch (error) {
      setLoginError(
        error.status === 401 || error.status === 403
          ? "Those credentials were not accepted. Use an administrator account."
          : error.message,
      );
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    if (!credentials) return;
    try {
      await loadDashboard(credentials);
    } catch (error) {
      setActionError(error.message);
    }
  }

  const rows = useMemo(
    () =>
      accounts.map((item) => {
        const account = accountOf(item);
        const book = passbooks[account.rdId];
        const installments = book?.installments || [];
        const nextDue = installments.find((row) => !row.paidDate);
        return {
          item,
          account,
          customer: customerOf(item),
          book,
          installments,
          nextDue,
          paidCount: book?.paidCount || 0,
        };
      }),
    [accounts, passbooks],
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter(({ account, customer }) =>
      [customer.name, account.accountNo, account.rdId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [rows, search]);

  const stats = useMemo(() => {
    const active = rows.filter(({ account }) => statusFor(account) === "ACTIVE");
    const pending = rows.reduce(
      (count, row) => count + row.installments.filter((part) => !part.paidDate).length,
      0,
    );
    return {
      activeAccounts: active.length,
      monthlyDeposit: active.reduce(
        (total, { account }) => total + Number(account.amount || 0),
        0,
      ),
      totalSaved: rows.reduce(
        (total, { book }) => total + Number(book?.totalDeposit || 0),
        0,
      ),
      pendingInstallments: pending,
    };
  }, [rows]);
  const selectedRow = selected
    ? rows.find(({ account }) => account.rdId === selected.account.rdId) || selected
    : null;

  async function submitRegistration(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const account = {
      customer: {
        name: form.get("customerName").trim(),
        address: form.get("address").trim(),
        birthDate: form.get("birthDate"),
        gender: form.get("gender"),
        occupation: form.get("occupation").trim(),
      },
      rdAccount: {
        accountNo: form.get("accountNo").trim(),
        amount: form.get("amount"),
        rdDate: form.get("rdDate"),
      },
      nominee: {
        nomineeName: form.get("nomineeName").trim(),
        nomineeAddress: form.get("nomineeAddress").trim(),
        nomineeAadhaar: form.get("nomineeAadhaar").trim() || null,
        nomineePan: form.get("nomineePan").trim().toUpperCase() || null,
      },
    };

    setBusyId("create");
    setActionError("");
    try {
      await createAccount(account, credentials);
      setShowCreate(false);
      formElement.reset();
      setNotice("Recurring deposit account created.");
      await loadDashboard(credentials);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePayment(installmentId) {
    if (!window.confirm("Record this installment as paid?")) return;
    setBusyId(installmentId);
    setActionError("");
    try {
      await payInstallment(installmentId, credentials);
      setNotice("Installment payment recorded.");
      await loadDashboard(credentials);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(row) {
    if (
      !window.confirm(
        `Delete RD account ${row.account.accountNo || row.account.rdId}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusyId(row.account.rdId);
    setActionError("");
    try {
      await deleteAccount(row.account.rdId, credentials);
      setSelected(null);
      setNotice("Recurring deposit account deleted.");
      await loadDashboard(credentials);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId(null);
    }
  }

  function logout() {
    setCredentials(null);
    setAccounts([]);
    setPassbooks({});
    setUsername("");
    setPassword("");
    setActionError("");
    setNotice("");
  }

  if (!credentials) {
    return (
      <main className="login-page">
        <section className="login-art">
          <div className="brand brand-light">
            <span className="brand-mark"><i className="bi bi-leaf-fill" /></span>
            <span>evergreen<span className="brand-period">.</span></span>
          </div>
          <div className="login-art-content">
            <span className="eyebrow">SMARTER SAVING STARTS HERE</span>
            <h1>Small steps.<br />A brighter tomorrow.</h1>
            <p>Manage recurring deposits and help every customer grow their savings, one month at a time.</p>
            <div className="login-art-card">
              <div className="art-card-icon"><i className="bi bi-graph-up-arrow" /></div>
              <div><small>THE POWER OF CONSISTENCY</small><strong>Save regularly. Grow steadily.</strong></div>
              <i className="bi bi-arrow-up-right ms-auto art-arrow" />
            </div>
          </div>
          <div className="login-art-footer">A calmer way to manage savings.</div>
        </section>
        <section className="login-form-panel">
          <div className="login-form-wrap">
            <div className="brand brand-mobile">
              <span className="brand-mark"><i className="bi bi-leaf-fill" /></span>
              <span>evergreen<span className="brand-period">.</span></span>
            </div>
            <span className="eyebrow text-green">ADMIN PORTAL</span>
            <h2>Welcome back</h2>
            <p className="muted-copy">Sign in with your administrator credentials to continue.</p>
            <form onSubmit={handleLogin} className="login-form">
              <label className="form-label" htmlFor="username">Username</label>
              <div className="input-with-icon">
                <i className="bi bi-person" />
                <input
                  autoComplete="username"
                  className="form-control"
                  id="username"
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Your admin username"
                  required
                  value={username}
                />
              </div>
              <label className="form-label mt-3" htmlFor="password">Password</label>
              <div className="input-with-icon">
                <i className="bi bi-lock" />
                <input
                  autoComplete="current-password"
                  className="form-control"
                  id="password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                  type="password"
                  value={password}
                />
              </div>
              {loginError && <div className="alert alert-danger py-2 mt-3">{loginError}</div>}
              <button className="btn btn-green w-100 mt-4" disabled={loading} type="submit">
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Connecting…</> : <>Sign in <i className="bi bi-arrow-right ms-2" /></>}
              </button>
            </form>
            <div className="secure-note"><i className="bi bi-shield-check" /> Secured with your bank administrator account</div>
          </div>
          <span className="login-copyright">© {new Date().getFullYear()} Evergreen Bank · RD Manager</span>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => setActivePage("Overview")}>
          <span className="brand-mark"><i className="bi bi-leaf-fill" /></span>
          <span>evergreen<span className="brand-period">.</span></span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          {[
            ["Overview", "bi-grid-1x2"],
            ["RD Accounts", "bi-wallet2"],
          ].map(([label, icon]) => (
            <button
              className={`side-link ${activePage === label ? "active" : ""}`}
              key={label}
              onClick={() => setActivePage(label)}
              type="button"
            >
              <i className={`bi ${icon}`} /> {label}
              {label === "RD Accounts" && <span className="nav-count">{accounts.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><i className="bi bi-lightbulb" /></span>
            <strong>Keep it growing</strong>
            <p>Consistency today creates confidence tomorrow.</p>
          </div>
          <div className="sidebar-user">
            <span className="user-avatar">{nameInitials(credentials.username)}</span>
            <span className="user-meta"><strong>{credentials.username}</strong><small>Administrator</small></span>
            <button aria-label="Sign out" className="icon-button ms-auto" onClick={logout} title="Sign out" type="button">
              <i className="bi bi-box-arrow-right" />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb-line"><span>Workspace</span><i className="bi bi-chevron-right" /><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <span className="today-label"><i className="bi bi-calendar3 me-2" />{shortDate.format(new Date())}</span>
            <button aria-label="Refresh data" className="icon-button refresh-button" disabled={loading} onClick={refresh} title="Refresh" type="button">
              <i className={`bi bi-arrow-clockwise ${loading ? "spin" : ""}`} />
            </button>
            <button aria-label="Sign out" className="icon-button" onClick={logout} title="Sign out" type="button">
              <i className="bi bi-box-arrow-right" />
            </button>
            <span className="topbar-avatar">{nameInitials(credentials.username)}</span>
          </div>
        </header>

        <div className="content-wrap">
          {actionError && (
            <div className="alert alert-danger alert-dismissible d-flex align-items-center gap-2" role="alert">
              <i className="bi bi-exclamation-circle" /><span>{actionError}</span>
              <button aria-label="Close" className="btn-close ms-auto" onClick={() => setActionError("")} type="button" />
            </div>
          )}
          {notice && (
            <div className="alert alert-success alert-dismissible d-flex align-items-center gap-2" role="status">
              <i className="bi bi-check-circle" /><span>{notice}</span>
              <button aria-label="Close" className="btn-close ms-auto" onClick={() => setNotice("")} type="button" />
            </div>
          )}

          <section className="welcome-row">
            <div>
              <span className="eyebrow text-green">YOUR SAVINGS AT A GLANCE</span>
              <h1>{activePage === "Overview" ? "Good things are growing." : "RD Accounts"}</h1>
              <p className="muted-copy">
                {activePage === "Overview"
                  ? "A clear view of every recurring deposit, all in one place."
                  : "Manage customer deposits and keep their savings on track."}
              </p>
            </div>
            <button className="btn btn-green add-account-button" onClick={() => setShowCreate(true)} type="button">
              <i className="bi bi-plus-lg me-2" />New RD account
            </button>
          </section>

          {activePage === "Overview" && (
            <>
              <section className="stats-grid">
                <StatCard icon="bi-wallet2" label="Active accounts" value={stats.activeAccounts} tone="green" foot="Currently growing" />
                <StatCard icon="bi-arrow-repeat" label="Monthly deposits" value={currency.format(stats.monthlyDeposit)} tone="blue" foot="Across active accounts" />
                <StatCard icon="bi-piggy-bank" label="Total saved" value={currency.format(stats.totalSaved)} tone="peach" foot="Deposits collected to date" />
                <StatCard icon="bi-calendar-check" label="Pending installments" value={stats.pendingInstallments} tone="lavender" foot="Across all accounts" />
              </section>
              <section className="feature-banner">
                <div className="feature-copy">
                  <span className="banner-tag"><i className="bi bi-stars me-1" /> STEADY SAVINGS, STRONGER FUTURES</span>
                  <h2>Every deposit brings<br className="d-none d-sm-block" /> a goal closer.</h2>
                  <p>Keep every account on track with a simple, timely overview.</p>
                  <button className="btn banner-button" onClick={() => setActivePage("RD Accounts")} type="button">
                    Explore accounts <i className="bi bi-arrow-right ms-2" />
                  </button>
                </div>
                <div className="banner-graphic" aria-hidden="true">
                  <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                  <div className="coin coin-back"><i className="bi bi-currency-rupee" /></div>
                  <div className="coin coin-front"><i className="bi bi-currency-rupee" /></div>
                  <div className="plant"><i className="bi bi-flower1" /></div>
                </div>
              </section>
            </>
          )}

          <section className="accounts-section">
            <div className="section-heading">
              <div><h2>{activePage === "Overview" ? "Recent accounts" : "All accounts"}</h2><p>Keep an eye on customer deposits and upcoming installments.</p></div>
              <div className="table-tools">
                <div className="search-box">
                  <i className="bi bi-search" />
                  <input aria-label="Search accounts" onChange={(event) => setSearch(event.target.value)} placeholder="Search accounts" value={search} />
                </div>
                <button className="btn btn-outline-green" onClick={() => setActivePage("RD Accounts")} type="button">View all <i className="bi bi-arrow-right ms-1" /></button>
              </div>
            </div>
            <div className="accounts-table-wrap">
              <table className="table accounts-table align-middle">
                <thead>
                  <tr><th>ACCOUNT HOLDER</th><th>ACCOUNT NUMBER</th><th>MONTHLY DEPOSIT</th><th>PROGRESS</th><th>NEXT INSTALLMENT</th><th>STATUS</th><th /></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="table-message" colSpan="7"><span className="spinner-border spinner-border-sm me-2" />Loading accounts…</td></tr>
                  ) : filteredRows.length === 0 ? (
                    <tr><td className="table-message" colSpan="7">
                      <span className="empty-state-icon"><i className="bi bi-wallet2" /></span>
                      <strong>{search ? "No matching accounts" : "Your first account starts here"}</strong>
                      <span>{search ? "Try a different account number or customer name." : "Create an RD account to see savings progress here."}</span>
                      {!search && <button className="btn btn-green btn-sm mt-3" onClick={() => setShowCreate(true)} type="button"><i className="bi bi-plus-lg me-1" /> Create account</button>}
                    </td></tr>
                  ) : (
                    filteredRows.slice(0, activePage === "Overview" ? 5 : undefined).map((row) => (
                      <AccountRow
                        busy={busyId === row.account.rdId}
                        key={row.account.rdId}
                        onOpen={() => setSelected(row)}
                        row={row}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Showing <strong>{filteredRows.length ? 1 : 0}–{activePage === "Overview" ? Math.min(filteredRows.length, 5) : filteredRows.length}</strong> of <strong>{filteredRows.length}</strong> accounts</span>
              <span><i className="bi bi-shield-check me-1" />Your data is protected</span>
            </div>
          </section>
          <footer className="page-footer">Built for steady growth <span>·</span> Evergreen Bank RD Manager</footer>
        </div>
      </main>

      {showCreate && (
        <Modal title="Open a recurring deposit" onClose={() => setShowCreate(false)}>
          <p className="modal-subtitle">Add the customer, deposit, and nominee details below.</p>
          <form onSubmit={submitRegistration}>
            <h3 className="form-section-title"><span>01</span> Customer details</h3>
            <div className="row g-3">
              <FormField label="Full name" name="customerName" required />
              <FormField label="Date of birth" name="birthDate" type="date" required />
              <FormField label="Address" name="address" required />
              <div className="col-md-6">
                <label className="form-label" htmlFor="gender">Gender</label>
                <select className="form-select" id="gender" name="gender" defaultValue="">
                  <option value="">Select</option><option>Female</option><option>Male</option><option>Other</option>
                </select>
              </div>
              <FormField label="Occupation" name="occupation" />
            </div>
            <h3 className="form-section-title mt-4"><span>02</span> Deposit details</h3>
            <div className="row g-3">
              <FormField label="Account number" name="accountNo" required />
              <FormField label="Monthly deposit (₹)" min="1" name="amount" required type="number" />
              <FormField label="Start date" min={today()} name="rdDate" required type="date" />
            </div>
            <h3 className="form-section-title mt-4"><span>03</span> Nominee details</h3>
            <div className="row g-3">
              <FormField label="Nominee full name" name="nomineeName" required />
              <FormField label="Nominee address" name="nomineeAddress" required />
              <FormField label="Aadhaar (optional)" maxLength="12" name="nomineeAadhaar" />
              <FormField label="PAN (optional)" maxLength="10" name="nomineePan" />
            </div>
            <div className="modal-actions">
              <button className="btn btn-light" onClick={() => setShowCreate(false)} type="button">Cancel</button>
              <button className="btn btn-green" disabled={busyId === "create"} type="submit">
                {busyId === "create" ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</> : <>Create account <i className="bi bi-arrow-right ms-2" /></>}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {selectedRow && (
        <Modal title="Account details" onClose={() => setSelected(null)}>
          <div className="detail-header">
            <span className="account-avatar large">{nameInitials(selectedRow.customer.name)}</span>
            <div><h3>{selectedRow.customer.name || "Customer"}</h3><span>RD account · {selectedRow.account.accountNo || `#${selectedRow.account.rdId}`}</span></div>
            <StatusBadge status={statusFor(selectedRow.account)} />
          </div>
          <div className="detail-metrics">
            <div><small>MONTHLY DEPOSIT</small><strong>{currency.format(Number(selectedRow.account.amount || 0))}</strong></div>
            <div><small>DEPOSITED SO FAR</small><strong>{currency.format(Number(selectedRow.book?.totalDeposit || 0))}</strong></div>
            <div><small>START DATE</small><strong>{formatDate(selectedRow.account.rdDate)}</strong></div>
          </div>
          <div className="passbook-heading"><h3>Installment history</h3><span>{selectedRow.paidCount} of {selectedRow.installments.length || 12} paid</span></div>
          <div className="passbook-list">
            {selectedRow.installments.length === 0 ? <p className="muted-copy mb-0">No installment history available yet.</p> : selectedRow.installments.map((part, index) => (
              <div className="passbook-row" key={part.installmentId}>
                <span className={`installment-dot ${part.paidDate ? "paid" : ""}`}>{part.paidDate ? <i className="bi bi-check" /> : String(index + 1).padStart(2, "0")}</span>
                <span className="installment-info"><strong>Installment {String(index + 1).padStart(2, "0")}</strong><small>Due {formatDate(part.dueDate)}{part.paidDate ? ` · Paid ${formatDate(part.paidDate)}` : ""}</small></span>
                {part.lateFee > 0 && <span className="late-fee">Late fee {currency.format(part.lateFee)}</span>}
                {part.paidDate ? <span className="paid-label">Paid</span> : (
                  <button className="btn btn-sm btn-pay" disabled={busyId === part.installmentId} onClick={() => handlePayment(part.installmentId)} type="button">
                    {busyId === part.installmentId ? <span className="spinner-border spinner-border-sm" /> : "Record payment"}
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="modal-actions">
            <button className="btn btn-outline-danger" disabled={busyId === selectedRow.account.rdId} onClick={() => handleDelete(selectedRow)} type="button"><i className="bi bi-trash3 me-1" /> Delete account</button>
            <button className="btn btn-light" onClick={() => setSelected(null)} type="button">Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, tone, foot }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><i className={`bi ${icon}`} /></div>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <span className="stat-foot"><i className="bi bi-arrow-up-right" /> {foot}</span>
    </article>
  );
}

function AccountRow({ row, onOpen, busy }) {
  const { account, customer, paidCount, nextDue, installments } = row;
  const progress = Math.min(Math.round((paidCount / 12) * 100), 100);
  return (
    <tr>
      <td><button className="holder-cell" onClick={onOpen} type="button"><span className="account-avatar">{nameInitials(customer.name)}</span><span><strong>{customer.name || "Customer"}</strong><small>{customer.occupation || "RD customer"}</small></span></button></td>
      <td><span className="account-number">{account.accountNo || `RD-${account.rdId}`}</span></td>
      <td><strong>{currency.format(Number(account.amount || 0))}</strong><small className="table-subtext">per month</small></td>
      <td><div className="progress-copy"><strong>{paidCount}/12</strong><span>{progress}%</span></div><div className="progress thin-progress"><div className="progress-bar" style={{ width: `${progress}%` }} /></div></td>
      <td>{nextDue ? <><strong>{formatDate(nextDue.dueDate)}</strong><small className="table-subtext">{nextDue.dueDate < today() ? "Payment overdue" : "Upcoming"}</small></> : <span className="muted-copy">All paid</span>}</td>
      <td><StatusBadge status={statusFor(account)} /></td>
      <td><button aria-label={`View ${customer.name || "account"}`} className="icon-button row-open" disabled={busy} onClick={onOpen} type="button"><i className="bi bi-chevron-right" /></button></td>
    </tr>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || "ACTIVE").toUpperCase();
  return <span className={`status-badge ${normalized === "ACTIVE" ? "status-active" : "status-closed"}`}><span />{normalized}</span>;
}

function FormField({ label, name, type = "text", required = false, ...props }) {
  return (
    <div className="col-md-6">
      <label className="form-label" htmlFor={name}>{label}{required && <span className="required-mark"> *</span>}</label>
      <input className="form-control" id={name} name={name} required={required} type={type} {...props} />
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop-custom" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="dialog-title" aria-modal="true" className="custom-modal" role="dialog">
        <header className="custom-modal-header">
          <div><span className="eyebrow text-green">EVERGREEN BANK</span><h2 id="dialog-title">{title}</h2></div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button"><i className="bi bi-x-lg" /></button>
        </header>
        <div className="custom-modal-body">{children}</div>
      </section>
    </div>
  );
}

export default App;
