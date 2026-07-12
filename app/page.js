"use client";

import { useEffect, useRef, useState } from "react";

const ACCOUNTS = {
  gabriel: { name: "Gabriel", password: "o4kkmQaSvqCU9U" },
  david: { name: "David", password: "cjGOg#%Z9@VDZH" },
};

const POLL_MS = 6000;

export default function Page() {
  const [selectedLogin, setSelectedLogin] = useState("gabriel");
  const [pw, setPw] = useState("");
  const [loginError, setLoginError] = useState("");
  const [currentUser, setCurrentUser] = useState(null); // 'gabriel' | 'david'
  const [tasks, setTasks] = useState([]);
  const [removingIds, setRemovingIds] = useState([]);
  const [newTitle, setNewTitle] = useState("");
  const [newOwner, setNewOwner] = useState("gabriel");
  const [loaded, setLoaded] = useState(false);

  const pwRef = useRef(pw);
  useEffect(() => {
    pwRef.current = pw;
  }, [pw]);

  // ---- fetch + poll ----
  async function fetchTasks() {
    try {
      const res = await fetch("/api/tasks", { cache: "no-store" });
      const data = await res.json();
      setTasks(data.tasks || []);
      setLoaded(true);
    } catch (e) {
      // network hiccup — leave current state, will retry on next poll
    }
  }

  useEffect(() => {
    if (!currentUser) return;
    fetchTasks();
    const interval = setInterval(fetchTasks, POLL_MS);
    const onFocus = () => fetchTasks();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [currentUser]);

  async function pushTasks(nextTasks) {
    setTasks(nextTasks);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth": ACCOUNTS[currentUser].password,
        },
        body: JSON.stringify({ tasks: nextTasks }),
      });
      const data = await res.json();
      if (data.tasks) setTasks(data.tasks);
    } catch (e) {
      // will reconcile on next poll
    }
  }

  function attemptLogin() {
    const acct = ACCOUNTS[selectedLogin];
    if (pw === acct.password) {
      setCurrentUser(selectedLogin);
      setLoginError("");
    } else {
      setLoginError("Wrong password. Try again.");
    }
  }

  function logout() {
    setCurrentUser(null);
    setPw("");
    setLoginError("");
    setLoaded(false);
  }

  function completeTask(id) {
    setRemovingIds((r) => [...r, id]);
    setTimeout(() => {
      setRemovingIds((r) => r.filter((x) => x !== id));
      pushTasks(tasks.filter((t) => t.id !== id));
    }, 350);
  }

  function addTask() {
    const title = newTitle.trim();
    if (!title) return;
    const newId = Math.max(0, ...tasks.map((t) => t.id)) + 1;
    pushTasks([...tasks, { id: newId, title, owner: newOwner, group: "Added" }]);
    setNewTitle("");
  }

  async function resetToDefault() {
    if (!confirm("Reset the board back to the default deliverable list? Anything checked off or added will be lost — for both of you.")) return;
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth": ACCOUNTS[currentUser].password,
        },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (data.tasks) setTasks(data.tasks);
    } catch (e) {}
  }

  const groups = {};
  tasks.forEach((t) => {
    if (!groups[t.group]) groups[t.group] = [];
    groups[t.group].push(t);
  });
  const total = tasks.length;
  const doneRemoving = removingIds.length;

  return (
    <>
      <style>{css}</style>

      {!currentUser && (
        <div id="login-screen">
          <div className="login-card">
            <div className="brand-eyebrow">The Natural Code — Internal</div>
            <h1 className="brand-title">
              Ops <span className="accent">Board</span>
            </h1>

            <div className="user-toggle">
              <button
                type="button"
                className={selectedLogin === "gabriel" ? "active" : ""}
                onClick={() => setSelectedLogin("gabriel")}
              >
                Gabriel
              </button>
              <button
                type="button"
                className={selectedLogin === "david" ? "active" : ""}
                onClick={() => setSelectedLogin("david")}
              >
                David
              </button>
            </div>

            <label htmlFor="pw">Password</label>
            <input
              id="pw"
              type="password"
              placeholder="Enter your password"
              autoComplete="off"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && attemptLogin()}
            />
            <div id="login-error">{loginError}</div>
            <button className="btn-primary" onClick={attemptLogin}>
              Enter
            </button>
          </div>
        </div>
      )}

      {currentUser && (
        <div id="board-screen">
          <header className="board-head">
            <div>
              <h1>Deliverables</h1>
              <div className="who">Signed in as {ACCOUNTS[currentUser].name}</div>
            </div>
            <button className="logout" onClick={logout}>
              Log out
            </button>
          </header>

          {!loaded && <div className="empty-state">Loading the board…</div>}

          {loaded && total === 0 && (
            <div className="empty-state">
              <span className="accent">All clear.</span>
              No open deliverables right now.
            </div>
          )}

          {loaded &&
            total > 0 &&
            Object.keys(groups).map((groupName) => (
              <div className="group" key={groupName}>
                <div className="group-title">{groupName}</div>
                {groups[groupName].map((task) => (
                  <div
                    className={"task" + (removingIds.includes(task.id) ? " removing" : "")}
                    key={task.id}
                  >
                    <input
                      type="checkbox"
                      onChange={() => completeTask(task.id)}
                      checked={removingIds.includes(task.id)}
                    />
                    <div className="task-body">
                      <div className="task-title">{task.title}</div>
                      <div className="task-meta">
                        <span className={"owner-pill owner-" + task.owner}>
                          {task.owner === "gabriel" ? "Gabriel" : "David"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}

          <div className="add-row">
            <input
              type="text"
              placeholder="Add a task..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
            />
            <select value={newOwner} onChange={(e) => setNewOwner(e.target.value)}>
              <option value="gabriel">Gabriel</option>
              <option value="david">David</option>
            </select>
            <button onClick={addTask}>Add</button>
          </div>

          <div className="footnote">
            Shared between both accounts — David sees what you add, and vice versa. Updates every few
            seconds automatically.{" "}
            <a href="#" onClick={(e) => { e.preventDefault(); resetToDefault(); }}>
              Reset to default list
            </a>
          </div>
        </div>
      )}
    </>
  );
}

const css = `
  :root{
    --bg:#060607;
    --panel:#0d0e10;
    --panel-2:#131417;
    --line:rgba(255,255,255,0.08);
    --text:#f3f1ef;
    --text-dim:#9a9691;
    --bordeaux:#8c1f2f;
    --bordeaux-2:#b23347;
    --coldblue:#10202E;
  }
  *{box-sizing:border-box;}
  body{
    margin:0;
    background:
      radial-gradient(circle at 15% 0%, rgba(140,31,47,0.10), transparent 45%),
      radial-gradient(circle at 90% 10%, rgba(16,32,46,0.35), transparent 40%),
      var(--bg);
    color:var(--text);
    font-family:'Inter',sans-serif;
    min-height:100vh;
  }
  .accent{font-family:'Playfair Display',serif;font-style:italic;color:var(--bordeaux-2);}

  #login-screen{
    width:100%;
    max-width:420px;
    margin:0 auto;
    padding:60px 32px;
  }
  .login-card{
    background:var(--panel);
    border:1px solid var(--line);
    border-radius:14px;
    padding:36px 30px;
    box-shadow:0 20px 60px rgba(0,0,0,0.5);
  }
  .brand-eyebrow{
    font-size:11px;
    letter-spacing:0.16em;
    text-transform:uppercase;
    color:var(--text-dim);
    margin-bottom:6px;
  }
  .brand-title{
    font-size:26px;
    font-weight:800;
    letter-spacing:-0.01em;
    margin:0 0 28px 0;
  }
  .user-toggle{
    display:flex;
    gap:8px;
    margin-bottom:20px;
    background:var(--panel-2);
    padding:4px;
    border-radius:10px;
    border:1px solid var(--line);
  }
  .user-toggle button{
    flex:1;
    padding:10px 0;
    background:transparent;
    border:none;
    border-radius:7px;
    color:var(--text-dim);
    font-family:'Inter',sans-serif;
    font-weight:600;
    font-size:14px;
    cursor:pointer;
  }
  .user-toggle button.active{
    background:var(--bordeaux);
    color:#fff;
  }
  label{
    display:block;
    font-size:12px;
    color:var(--text-dim);
    margin-bottom:8px;
  }
  input[type="password"], input[type="text"]{
    width:100%;
    padding:13px 14px;
    background:var(--panel-2);
    border:1px solid var(--line);
    border-radius:8px;
    color:var(--text);
    font-family:'Inter',sans-serif;
    font-size:14px;
    outline:none;
  }
  input[type="password"]:focus, input[type="text"]:focus{border-color:var(--bordeaux-2);}
  #login-error{
    color:var(--bordeaux-2);
    font-size:13px;
    margin-top:12px;
    min-height:16px;
  }
  .btn-primary{
    width:100%;
    margin-top:20px;
    padding:13px 0;
    background:var(--bordeaux);
    border:none;
    border-radius:8px;
    color:#fff;
    font-weight:700;
    font-size:14px;
    cursor:pointer;
  }
  .btn-primary:hover{background:var(--bordeaux-2);}

  #board-screen{
    max-width:760px;
    margin:0 auto;
    padding:36px 24px 80px;
  }
  .board-head{
    display:flex;
    align-items:center;
    justify-content:space-between;
    margin-bottom:28px;
    padding-bottom:20px;
    border-bottom:1px solid var(--line);
  }
  .board-head h1{
    font-size:20px;
    font-weight:800;
    margin:0;
  }
  .who{
    font-size:12px;
    color:var(--text-dim);
    margin-top:4px;
  }
  .logout{
    background:transparent;
    border:1px solid var(--line);
    color:var(--text-dim);
    padding:8px 14px;
    border-radius:7px;
    font-size:12px;
    cursor:pointer;
  }
  .logout:hover{border-color:var(--bordeaux-2);color:var(--text);}

  .group{margin-bottom:26px;}
  .group-title{
    font-size:11px;
    text-transform:uppercase;
    letter-spacing:0.14em;
    color:var(--text-dim);
    margin-bottom:10px;
    padding-left:2px;
  }
  .task{
    display:flex;
    align-items:flex-start;
    gap:12px;
    background:var(--panel);
    border:1px solid var(--line);
    border-radius:10px;
    padding:14px 16px;
    margin-bottom:8px;
    transition:opacity .35s ease, transform .35s ease, max-height .35s ease, margin .35s ease, padding .35s ease;
  }
  .task.removing{
    opacity:0;
    transform:translateX(10px);
    max-height:0;
    margin-bottom:0;
    padding-top:0;
    padding-bottom:0;
    overflow:hidden;
  }
  .task input[type="checkbox"]{
    appearance:none;
    -webkit-appearance:none;
    width:19px;
    height:19px;
    min-width:19px;
    border:1.5px solid var(--text-dim);
    border-radius:5px;
    margin-top:2px;
    cursor:pointer;
    position:relative;
  }
  .task input[type="checkbox"]:checked{
    background:var(--bordeaux);
    border-color:var(--bordeaux);
  }
  .task input[type="checkbox"]:checked::after{
    content:'';
    position:absolute;
    left:5px;top:1px;
    width:5px;height:9px;
    border:solid white;
    border-width:0 2px 2px 0;
    transform:rotate(45deg);
  }
  .task-body{flex:1;}
  .task-title{
    font-size:14px;
    font-weight:600;
    line-height:1.4;
  }
  .task-meta{
    font-size:12px;
    color:var(--text-dim);
    margin-top:3px;
  }
  .owner-pill{
    font-size:10px;
    font-weight:700;
    letter-spacing:0.03em;
    padding:2px 8px;
    border-radius:20px;
    text-transform:uppercase;
  }
  .owner-gabriel{background:rgba(178,51,71,0.18);color:#e08a97;}
  .owner-david{background:rgba(16,32,46,0.55);color:#7fa7c2;border:1px solid rgba(127,167,194,0.25);}

  .empty-state{
    text-align:center;
    padding:50px 20px;
    color:var(--text-dim);
    font-size:14px;
  }
  .empty-state .accent{font-size:20px;display:block;margin-bottom:8px;}

  .add-row{
    display:flex;
    gap:8px;
    margin-top:30px;
  }
  .add-row input[type="text"]{flex:1;}
  .add-row select{
    padding:12px 10px;
    background:var(--panel-2);
    border:1px solid var(--line);
    border-radius:8px;
    color:var(--text);
    font-size:12px;
  }
  .add-row button{
    padding:0 18px;
    background:var(--bordeaux);
    border:none;
    border-radius:8px;
    color:#fff;
    font-weight:700;
    font-size:13px;
    cursor:pointer;
  }
  .add-row button:hover{background:var(--bordeaux-2);}

  .footnote{
    text-align:center;
    font-size:11px;
    color:var(--text-dim);
    margin-top:40px;
    opacity:0.75;
  }
  .footnote a{color:inherit;text-decoration:underline;cursor:pointer;}

  @media (max-width:480px){
    #board-screen{padding:24px 16px 60px;}
    .add-row{flex-wrap:wrap;}
    .add-row select{flex:1;}
  }
`;
