import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, ChevronDown, MapPin, Mic, Pencil, RotateCcw, Search, ShieldCheck, Volume2, X } from 'lucide-react';
import StatusTimeline from './components/StatusTimeline.jsx';
import { api } from './services/api.js';
import { createSpeechRecognition, languageOptions, speak } from './utils/speech.js';
import { categoryLabels, departmentLabels, statusLabels, translations } from './utils/translations.js';

const categories = ['Damaged Roads', 'Water Supply', 'Garbage', 'Blocked Drains', 'Streetlights'];
const categoryDepartments = {
  'Damaged Roads': 'Public Works Department', 'Water Supply': 'Water Board', Garbage: 'Sanitation Department',
  'Blocked Drains': 'Drainage Department', Streetlights: 'Electricity Board',
};

function Brand({ onAdmin, text }) {
  return <header className="topbar">
    <button className="brand" onClick={() => window.location.reload()} aria-label="VAANI home">
      <span className="brand-mark"><ShieldCheck size={24} /></span><span>VAANI</span>
    </button>
    <button className="admin-link" onClick={onAdmin}>{text.administration}</button>
  </header>;
}

function App() {
  const [view, setView] = useState('home');
  const [language, setLanguage] = useState(languageOptions[0]);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState(null);
  const [typedText, setTypedText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [lookupTicket, setLookupTicket] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [adminRows, setAdminRows] = useState([]);
  const recognitionRef = useRef(null);
  const text = translations[language.value];

  useEffect(() => {
    document.documentElement.lang = language.value;
  }, [language]);

  useEffect(() => {
    if (view === 'home') {
      const timer = setTimeout(() => speak('Namaste! Tell me what problem you are facing in your area and where it is.', language.code), 500);
      return () => clearTimeout(timer);
    }
  }, []);

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function startListening() {
    setError('');
    setTranscript('');
    setDraft(null);
    const recognition = createSpeechRecognition(language.code);
    if (!recognition) {
      setView('review');
      setError(text.micUnsupported);
      speak(text.micUnsupportedSpeech, language.code);
      return;
    }
    recognitionRef.current = recognition;
    let finalTranscript = '';
    recognition.onstart = () => setListening(true);
    recognition.onresult = event => {
      let text = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) text += event.results[i][0].transcript;
      finalTranscript = text;
      setTranscript(text);
    };
    recognition.onerror = event => {
      setListening(false);
      if (event.error === 'not-allowed') setError(text.micDenied);
      else if (event.error === 'no-speech') setError(text.noSpeech);
      else if (event.error === 'audio-capture') setError(text.noMicrophone);
      else setError(text.voiceError);
      setView('review');
    };
    recognition.onend = () => {
      setListening(false);
      if (finalTranscript.trim()) processDescription(finalTranscript);
      else setView('review');
    };
    try { recognition.start(); setView('listening'); }
    catch { setError(text.micBusy); setView('review'); }
  }

  async function processDescription(description) {
    const clean = description.trim();
    if (!clean) { setError(text.enterDescription); return; }
    setLoading(true); setError('');
    try {
      const result = await api.classify(clean);
      const data = result.data;
      setDraft({
        description: clean,
        category: data.category === 'Unclear' ? '' : data.category,
        department: data.category === 'Unclear' ? '' : data.department,
        location: data.location || '',
        phone: '',
        confidence: data.confidence,
      });
      setView('review');
      const followUp = data.category === 'Unclear'
        ? text.unclearFollowUp
        : data.location
          ? text.understoodAt(categoryLabels[language.value][data.category] || data.category, data.location)
          : text.understoodCategory(categoryLabels[language.value][data.category] || data.category);
      speak(followUp, language.code);
    } catch (requestError) { setError(requestError.message); setView('review'); }
    finally { setLoading(false); }
  }

  function submitTyped() { processDescription(typedText); }

  function updateCategory(category) {
    setDraft(current => ({ ...current, category, department: categoryDepartments[category] || '' }));
  }

  async function confirmComplaint() {
    if (loading) return;
    if (!draft?.category) { setError(text.chooseIssue); return; }
    if (!draft.location.trim()) { setError(text.enterLocation); return; }
    setLoading(true); setError('');
    try {
      const result = await api.createComplaint({ ...draft, confirmed: true });
      setReceipt(result.data);
      setView('receipt');
      speak(language.value === 'kn'
        ? `ನಿಮ್ಮ ದೂರು ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಟಿಕೆಟ್ ಸಂಖ್ಯೆ ${result.data.ticket_id}.`
        : `Your complaint has been submitted successfully. Your ticket number is ${result.data.ticket_id}.`, language.code);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  async function lookup() {
    setError(''); setLookupResult(null); setLoading(true);
    try { const result = await api.lookup(lookupTicket.trim().toUpperCase()); setLookupResult(result.data); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  async function openAdmin() {
    setView('admin'); setError('');
    try { const result = await api.list(); setAdminRows(result.data); }
    catch (requestError) { setError(requestError.message); }
  }

  async function changeStatus(ticketId, status) {
    try {
      await api.updateStatus(ticketId, status);
      openAdmin();
    } catch (requestError) { setError(requestError.message); }
  }

  const counts = ['Submitted','Assigned','In Progress','Resolved'].map(status => ({ status, count: adminRows.filter(row => row.status === status).length }));

  return <div className="app-shell">
    <Brand onAdmin={openAdmin} text={text} />
    <main>
      {view === 'home' && <section className="home-view">
        <div className="language-control">
          <label htmlFor="language">{text.language}</label>
          <select id="language" value={language.value} onChange={event => {
            const selectedLanguage = languageOptions.find(item => item.value === event.target.value);
            setLanguage(selectedLanguage);
            if (view === 'home') speak(selectedLanguage.value === 'kn'
              ? 'ನಿಮ್ಮ ಪ್ರದೇಶದ ಸಮಸ್ಯೆಯನ್ನು ತಿಳಿಸಿ ಮತ್ತು ಸ್ಥಳವನ್ನು ಹೇಳಿ.'
              : 'Tell me what problem you are facing in your area and where it is.', selectedLanguage.code);
          }}>
            {languageOptions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select><ChevronDown size={16} />
        </div>
        <div className="hero">
          <p className="eyebrow">{text.eyebrow}</p>
          <h1>{text.headline} <span>{text.headlineAccent}</span></h1>
          <p className="hero-copy">{text.heroCopy}</p>
          <button className="mic-button" onClick={startListening} aria-label={text.tapToSpeak}><Mic size={42} /></button>
          <strong className="mic-label">{text.tapToSpeak}</strong>
          <p className="helper">{text.helper}</p>
        </div>
        <div className="home-actions">
          <button className="secondary-button" onClick={() => { setView('status'); setLookupResult(null); setError(''); }}><Search size={19} /> {text.checkStatus}</button>
          <button className="text-button" onClick={() => { setView('review'); setDraft(null); }}>{text.typeInstead}</button>
        </div>
        <div className="category-strip" aria-label={text.supportedCategories}>
          {categories.map((category, index) => <span key={category}><b>{index + 1}</b>{categoryLabels[language.value][category]}</span>)}
        </div>
      </section>}

      {view === 'listening' && <section className="panel listening-view">
        <button className="back-button" onClick={() => { stopListening(); setView('home'); }}><ArrowLeft size={19} /> {text.back}</button>
        <div className="listening-icon"><Mic size={36} /></div>
        <h2>{text.listening}</h2>
        <div className="sound-wave" aria-label={text.recording}>{[1,2,3,4,5,6,7,8,9,10,11,12].map(item => <i key={item} />)}</div>
        <p className="recognized-text">{transcript || text.speakNow}</p>
        <div className="button-row"><button className="primary-button" onClick={stopListening}><X size={18} /> {text.stop}</button><button className="secondary-button" onClick={startListening}><RotateCcw size={18} /> {text.retry}</button></div>
      </section>}

      {view === 'review' && <section className="panel review-view">
        <button className="back-button" onClick={() => setView('home')}><ArrowLeft size={19} /> {text.back}</button>
        <h2>{text.review}</h2>
        {!draft && <div className="typed-fallback">
          <label htmlFor="complaintText">{text.describeProblem}</label>
          <textarea id="complaintText" value={typedText} onChange={event => setTypedText(event.target.value)} placeholder={text.typedPlaceholder} />
          <button className="primary-button" disabled={loading} onClick={submitTyped}>{loading ? text.understanding : text.continue}</button>
        </div>}
        {draft && <>
          <div className="prompt-card"><Volume2 size={20} /><p>{draft.location ? text.identifiedPrompt(categoryLabels[language.value][draft.category] || draft.category, draft.location) : text.unclearPrompt}</p><button onClick={() => speak(draft.location ? text.identifiedPrompt(categoryLabels[language.value][draft.category] || draft.category, draft.location) : text.landmarkPrompt, language.code)} aria-label={text.replay}><Volume2 size={18} /></button></div>
          <div className="summary-grid">
            <label>{text.issueType}<select value={draft.category} onChange={event => updateCategory(event.target.value)}><option value="">{text.chooseCategory}</option>{categories.map(category => <option key={category} value={category}>{categoryLabels[language.value][category]}</option>)}</select></label>
            <label>{text.department}<input value={language.value === 'kn' ? departmentLabels[draft.department] || draft.department : draft.department} readOnly /></label>
            <label className="wide">{text.location}<div className="input-icon"><MapPin size={18} /><input value={draft.location} onChange={event => setDraft(current => ({ ...current, location: event.target.value }))} placeholder={text.locationPlaceholder} /></div></label>
            <label className="wide">{text.description}<textarea value={draft.description} onChange={event => setDraft(current => ({ ...current, description: event.target.value }))} /></label>
            <label>{text.phone} <span>{text.optional}</span><input type="tel" value={draft.phone} onChange={event => setDraft(current => ({ ...current, phone: event.target.value }))} placeholder={text.phonePlaceholder} /></label>
            <label>{text.date}<input value={new Date().toLocaleDateString(language.value === 'kn' ? 'kn-IN' : 'en-IN')} readOnly /></label>
          </div>
          <p className="confirmation-question">{text.isCorrect}</p>
          <div className="button-row"><button className="confirm-button" disabled={loading} onClick={confirmComplaint}><CheckCircle2 size={20} /> {loading ? text.submitting : text.confirmSubmit}</button><button className="secondary-button" onClick={() => { setDraft(null); setTypedText(draft.description); }}><Pencil size={18} /> {text.edit}</button></div>
        </>}
        {error && <div className="error-message" role="alert">{error}</div>}
      </section>}

      {view === 'receipt' && receipt && <section className="panel receipt-view">
        <div className="success-mark"><CheckCircle2 size={46} /></div><p className="success-label">{text.complaintRegistered}</p>
        <h2>{receipt.ticket_id}</h2><p className="ticket-caption">{text.ticketNumber}</p>
        <div className="receipt-card"><p><span>{text.issue}</span><strong>{categoryLabels[language.value][receipt.category] || receipt.category}</strong></p><p><span>{text.location}</span><strong>{receipt.location}</strong></p><p><span>{text.department}</span><strong>{language.value === 'kn' ? departmentLabels[receipt.department] || receipt.department : receipt.department}</strong></p><p><span>{text.status}</span><strong>{statusLabels[language.value][receipt.status]}</strong></p></div>
        <StatusTimeline status={receipt.status} language={language.value} />
        <button className="primary-button" onClick={() => { setView('home'); setDraft(null); setTypedText(''); }}>{text.continue}</button>
      </section>}

      {view === 'status' && <section className="panel status-view">
        <button className="back-button" onClick={() => setView('home')}><ArrowLeft size={19} /> {text.back}</button>
        <h2>{text.statusTitle}</h2><p>{text.enterTicket}</p>
        <div className="lookup-row"><label htmlFor="ticket">{text.ticketId}</label><div><input id="ticket" value={lookupTicket} onChange={event => setLookupTicket(event.target.value.toUpperCase())} placeholder="VN-4082" /><button className="primary-button" onClick={lookup} disabled={loading}><Search size={18} /> {text.track}</button></div></div>
        {error && <div className="error-message" role="alert">{error}</div>}
        {lookupResult && <div className="lookup-result"><div className="result-heading"><div><span>{text.ticket}</span><h3>{lookupResult.ticket_id}</h3></div><span className="status-badge">{statusLabels[language.value][lookupResult.status]}</span></div><p><MapPin size={17} /> {lookupResult.location}</p><p><Building2 size={17} /> {language.value === 'kn' ? departmentLabels[lookupResult.department] || lookupResult.department : lookupResult.department}</p><p><strong>{categoryLabels[language.value][lookupResult.category] || lookupResult.category}</strong></p><StatusTimeline status={lookupResult.status} language={language.value} /></div>}
        <div className="sample-tickets"><span>{text.demoTickets}</span><button onClick={() => setLookupTicket('VN-4082')}>VN-4082</button><button onClick={() => setLookupTicket('VN-1045')}>VN-1045</button><button onClick={() => setLookupTicket('VN-7721')}>VN-7721</button></div>
      </section>}

      {view === 'admin' && <section className="panel admin-view">
        <button className="back-button" onClick={() => setView('home')}><ArrowLeft size={19} /> {text.back}</button><h2>{text.adminTitle}</h2>
        <p className="prototype-note">{text.prototypeNote}</p>
        <div className="stats-grid">{counts.map(item => <article key={item.status}><span>{statusLabels[language.value][item.status]}</span><strong>{item.count}</strong></article>)}</div>
        {error && <div className="error-message" role="alert">{error}</div>}
        <div className="table-wrap"><table><thead><tr><th>{text.ticket}</th><th>{text.category}</th><th>{text.location}</th><th>{text.department}</th><th>{text.status}</th></tr></thead><tbody>{adminRows.map(row => <tr key={row.id}><td>{row.ticket_id}</td><td>{categoryLabels[language.value][row.category] || row.category}</td><td>{row.location}</td><td>{language.value === 'kn' ? departmentLabels[row.department] || row.department : row.department}</td><td><select aria-label={text.statusFor(row.ticket_id)} value={row.status} onChange={event => changeStatus(row.ticket_id, event.target.value)}>{['Submitted','Assigned','In Progress','Resolved'].map(status => <option key={status} value={status}>{statusLabels[language.value][status]}</option>)}</select></td></tr>)}</tbody></table></div>
      </section>}
    </main>
  </div>;
}

export default App;
