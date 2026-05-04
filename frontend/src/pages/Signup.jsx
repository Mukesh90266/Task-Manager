import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { RiEyeLine, RiEyeOffLine, RiLockLine, RiMailLine, RiUserLine } from 'react-icons/ri';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import Spinner from '../components/Spinner';

const Signup = () => {
  const { login, token } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  if (token) { navigate('/dashboard', { replace: true }); return null; }

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Minimum 6 characters';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup', form);
      login(data.token, data.user);
      toast.success(`Welcome, ${data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-brand">
        <div className="animate-fade-in">
          <div className="sidebar-logo-icon" style={{ width: 60, height: 60, fontSize: '2rem', marginBottom: 32 }}>⚡</div>
          <h1>Join the <br /><span style={{ color: 'var(--primary)' }}>Revolution</span>.</h1>
          <p style={{ marginTop: 24, fontSize: '1.1rem', opacity: 0.8 }}>
            Join thousands of teams shipping faster and smarter with 
            TeamFlow's modern collaboration engine.
          </p>
          
          <div style={{ marginTop: 48, display: 'grid', gap: 20 }}>
            {[
              { icon: '🎨', title: 'Curated Themes', desc: 'Personalize your workspace' },
              { icon: '📊', title: 'Advanced Analytics', desc: 'Data-driven decision making' },
              { icon: '🌍', title: 'Global Access', desc: 'Work from anywhere seamlessly' }
            ].map(f => (
              <div key={f.title} style={{ 
                display: 'flex', gap: 16, alignItems: 'center', 
                padding: '16px', borderRadius: '16px', 
                background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)'
              }}>
                <span style={{ fontSize: '1.5rem' }}>{f.icon}</span>
                <div>
                  <h4 style={{ fontSize: '1rem', color: '#fff' }}>{f.title}</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-box card animate-fade-in">
          <h2 style={{ fontSize: '2rem', marginBottom: 8 }}>Create account</h2>
          <p style={{ marginBottom: 32 }}>Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link></p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label>Full name</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}>
                  <RiUserLine size={20} />
                </span>
                <input
                  type="text"
                  placeholder="Jane Doe"
                  style={{ paddingLeft: 48 }}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label>Email address</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}>
                  <RiMailLine size={20} />
                </span>
                <input
                  type="email"
                  placeholder="name@company.com"
                  style={{ paddingLeft: 48 }}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}>
                  <RiLockLine size={20} />
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  style={{ paddingLeft: 48, paddingRight: 48 }}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                >
                  {showPass ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading}
              style={{ justifyContent: 'center', marginTop: 12, height: 52 }}
            >
              {loading ? <Spinner size="sm" /> : 'Get Started Now'}
            </button>
          </form>

          <p style={{ marginTop: 24, fontSize: '0.8rem', color: 'var(--text-dim)', textAlign: 'center' }}>
            By signing up, you agree to our <a href="#" style={{ color: 'var(--text-muted)' }}>Terms of Service</a> and <a href="#" style={{ color: 'var(--text-muted)' }}>Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;

