import { useState, useEffect } from "react";
import { signup, login, addContact } from "./api";
import "./App.css";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [user, setUser] = useState(null);

  const [signupForm, setSignupForm] = useState({});
  const [loginForm, setLoginForm] = useState({});
  const [contactForm, setContactForm] = useState({});
  const [contacts, setContacts] = useState([]);
  const [editIndex, setEditIndex] = useState(null);

  useEffect(() => {
    if (screen === "contacts" && user) {
      async function fetchContacts() {
        const res = await fetch(`http://localhost:5000/contacts/${user.username}`);
        const data = await res.json();
        setContacts(data.contacts || []);
      }
      fetchContacts();
    }
  }, [screen, user]);

  // ---------------- Signup ----------------
  const handleSignup = async () => {
    if (signupForm.password !== signupForm.confirm_password) return alert("Passwords do not match");
    try {
      const res = await signup(signupForm);
      alert(res.message);
      setSignupForm({});
      setScreen("login");
    } catch {
      alert("Signup failed");
    }
  };

  // ---------------- Login ----------------
  const handleLogin = async () => {
    const res = await login(loginForm);
    if (res.user) {
      setUser(res.user);
      setLoginForm({});
      setScreen("contacts");
    } else alert(res.message);
  };

  // ---------------- Logout ----------------
  const handleLogout = () => {
    setUser(null);
    setContacts([]);
    setContactForm({});
    setEditIndex(null);
    setScreen("home");
  };

  // ---------------- Save Contact ----------------
  const handleSaveContact = async () => {
    if (!contactForm.name || !contactForm.phone) return alert("Name and phone required");
    if (!/^\d{10}$/.test(contactForm.phone)) return alert("Phone number must be exactly 10 digits");

    try {
      if (editIndex === null) {
        const res = await addContact({ ...contactForm, user_id: user.username });
        if (res.message === "Contact added") setContacts([...contacts, contactForm]);
        alert(res.message);
      } else {
        const response = await fetch(`http://localhost:5000/contacts/${user.username}/${editIndex}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(contactForm),
        });
        const data = await response.json();
        if (data.message === "Contact updated") {
          const updatedContacts = [...contacts];
          updatedContacts[editIndex] = contactForm;
          setContacts(updatedContacts);
          setEditIndex(null);
        }
        alert(data.message);
      }
    } catch (err) {
      alert(err.message);
    }
    setContactForm({});
  };

  // ---------------- Edit / Delete ----------------
  const handleEditClick = (index) => {
    setContactForm(contacts[index]);
    setEditIndex(index);
  };

  const handleDeleteContact = async (index) => {
    const res = await fetch(`http://localhost:5000/contacts/${user.username}/${index}`, { method: "DELETE" });
    const data = await res.json();
    alert(data.message);
    setContacts(contacts.filter((_, i) => i !== index));
  };

  // ---------------- JSX -------------------
  const renderHome = () => (
    <div className="container">
      <button className="btn" onClick={() => setScreen("signup")}>Signup</button>
      <button className="btn" onClick={() => setScreen("login")}>Login</button>
    </div>
  );

  const renderSignup = () => (
    <div className="container">
      <h2>Signup</h2>
      <input placeholder="First Name*" value={signupForm.first_name || ""} onChange={(e) => setSignupForm({ ...signupForm, first_name: e.target.value })} />
      <input placeholder="Last Name" value={signupForm.last_name || ""} onChange={(e) => setSignupForm({ ...signupForm, last_name: e.target.value })} />
      <input placeholder="Username*" value={signupForm.username || ""} onChange={(e) => setSignupForm({ ...signupForm, username: e.target.value })} />
      <input type="password" placeholder="Password*" value={signupForm.password || ""} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} />
      <input type="password" placeholder="Confirm Password*" value={signupForm.confirm_password || ""} onChange={(e) => setSignupForm({ ...signupForm, confirm_password: e.target.value })} />
      <input placeholder="Age*" value={signupForm.age || ""} onChange={(e) => setSignupForm({ ...signupForm, age: e.target.value })} />
      <input placeholder="Gender*" value={signupForm.gender || ""} onChange={(e) => setSignupForm({ ...signupForm, gender: e.target.value })} />
      <button className="btn" onClick={handleSignup}>Submit</button>
      <button className="btn btn-secondary" onClick={() => setScreen("home")}>Back</button>
    </div>
  );

  const renderLogin = () => (
    <div className="container">
      <h2>Login</h2>
      <input placeholder="Username*" value={loginForm.username || ""} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} />
      <input type="password" placeholder="Password*" value={loginForm.password || ""} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
      <button className="btn" onClick={handleLogin}>Login</button>
      <button className="btn btn-secondary" onClick={() => setScreen("home")}>Back</button>
    </div>
  );

  const renderContacts = () => (
    <div className="container">
      <h2>Welcome {user.first_name}</h2>
      <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
      <input placeholder="Contact Name*" value={contactForm.name || ""} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} />
      <input placeholder="Phone*" value={contactForm.phone || ""} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
      <input placeholder="Alt Phone" value={contactForm.alt_phone || ""} onChange={(e) => setContactForm({ ...contactForm, alt_phone: e.target.value })} />
      <input placeholder="Description" value={contactForm.description || ""} onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })} />

      <button className="btn" onClick={handleSaveContact}>{editIndex === null ? "Add Contact" : "Save Changes"}</button>

      <h3>All Contacts</h3>
      {contacts.map((c, i) => (
        <div key={i} className="contact-card">
          <p><b>{c.name}</b> - {c.phone}</p>
          <p>{c.alt_phone} | {c.description}</p>
          <button className="btn btn-small" onClick={() => handleEditClick(i)}>Edit</button>
          <button className="btn btn-small btn-secondary" onClick={() => handleDeleteContact(i)}>Delete</button>
        </div>
      ))}
    </div>
  );

  if (screen === "home") return renderHome();
  if (screen === "signup") return renderSignup();
  if (screen === "login") return renderLogin();
  if (screen === "contacts") return renderContacts();
}
