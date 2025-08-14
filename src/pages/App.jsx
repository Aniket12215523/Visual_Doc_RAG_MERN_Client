import React, { useState } from 'react';
import axios from 'axios';
import Upload from '../components/Upload.jsx';
import Query from '../components/Query.jsx';
import './App.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8081';

export default function App() {
  const [ready, setReady] = useState(false);
  const [contexts, setContexts] = useState([]);
  const [answer, setAnswer] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState([]); // Initialize as empty array
  const [isQuerying, setIsQuerying] = useState(false);

  const onUpload = async (files) => {
    if (!files || files.length === 0) return;
    
    setIsProcessing(true);
    setProcessingStatus([]); // Reset to empty array
    
    const sessionId = Date.now().toString();
    let eventSource = null;

    try {
      // Set up Server-Sent Events connection for real-time updates
      eventSource = new EventSource(`${API}/api/upload/progress/${sessionId}`);
      
      eventSource.onmessage = (event) => {
        try {
          const statusData = JSON.parse(event.data);
          
          if (statusData.type === 'complete') {
            eventSource.close();
            return;
          }
          
          setProcessingStatus(prev => {
            const currentStatus = Array.isArray(prev) ? prev : [];
            return [...currentStatus, statusData];
          });
        } catch (parseError) {
          console.error('Error parsing SSE data:', parseError);
        }
      };
      
      eventSource.onerror = (error) => {
        console.error('SSE Error:', error);
        eventSource.close();
      };
      
      // Upload files with session ID header
      const form = new FormData();
      [...files].forEach(f => form.append('files', f));
      
      const { data } = await axios.post(`${API}/api/upload`, form, {
        headers: {
          'X-Session-ID': sessionId
        }
      });
      
      setReady(true);
      
      // Add final success status if not already added by SSE
      setTimeout(() => {
        setProcessingStatus(prev => {
          const currentStatus = Array.isArray(prev) ? prev : [];
          const hasCompleteMessage = currentStatus.some(status => 
            status.message && status.message.includes('Processing complete!')
          );
          
          if (!hasCompleteMessage) {
            return [
              ...currentStatus,
              { type: 'success', emoji: '🎉', message: `Successfully ingested ${data.ingested.reduce((a,b)=>a + (b.count||0), 0)} chunks!` }
            ];
          }
          return currentStatus;
        });
      }, 500);
      
    } catch (error) {
      if (eventSource) {
        eventSource.close();
      }
      setProcessingStatus(prev => {
        const currentStatus = Array.isArray(prev) ? prev : [];
        return [
          ...currentStatus,
          { type: 'error', emoji: '❌', message: `Error: ${error.message}` }
        ];
      });
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        // Keep the status visible for a moment before clearing
        setTimeout(() => setProcessingStatus([]), 3000);
      }, 2000);
    }
  };

  const onQuery = async (question, topK) => {
    setIsQuerying(true);
    try {
      const { data } = await axios.post(`${API}/api/query`, { question, topK });
      setAnswer(data.answer);
      setContexts(data.contexts || []);
    } catch (error) {
      setAnswer(`Error: ${error.message}`);
      setContexts([]);
    } finally {
      setIsQuerying(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <span className="title-emoji">📄🔎</span>
            Visual Document Analysis RAG
            <span className="title-badge">MERN + Finance</span>
          </h1>
          <p className="app-subtitle">
            PDFs • Images • Scans • Tables • Charts • Mixed content
          </p>
        </div>
      </header>

      <main className="app-main">
        <section className="upload-query-section">
          <div className="section-card">
            <h3 className="section-title">
              <span className="step-number">1</span>
              Upload Documents
            </h3>
            <Upload 
              onUpload={onUpload} 
              isProcessing={isProcessing}
              processingStatus={processingStatus}
            />
          </div>

          <div className="section-card">
            <h3 className="section-title">
              <span className="step-number">2</span>
              Ask Questions
            </h3>
            <Query 
              onQuery={onQuery} 
              disabled={!ready} 
              isLoading={isQuerying}
            />
          </div>
        </section>

        <section className="results-section">
          <div className="answer-card">
            <h3 className="section-title">
              🧠 AI Answer
            </h3>
            <div className={`answer-content ${isQuerying ? 'loading' : ''}`}>
              {isQuerying ? (
                <div className="answer-loading">
                  <div className="spinner large"></div>
                  <p>Analyzing documents and generating answer...</p>
                </div>
              ) : (
                <div className="answer-text">
                  {answer || 'Ask a question to get started!'}
                </div>
              )}
            </div>
          </div>

          <div className="contexts-card">
            <h3 className="section-title">
              🔎 Retrieved Context
              {contexts.length > 0 && <span className="context-count">{contexts.length} results</span>}
            </h3>
            <div className="contexts-container">
              {contexts.length === 0 ? (
                <div className="no-contexts">
                  <div className="no-contexts-icon">📄</div>
                  <p>No context retrieved yet</p>
                </div>
              ) : (
                contexts.map((c, i) => (
                  <details key={i} className="context-item">
                    <summary className="context-summary">
                      <div className="context-header">
                        <span className="context-number">#{i + 1}</span>
                        <span className="context-score">
                          Score: {c.score?.toFixed(3)}
                        </span>
                        <span className="context-type">{c.type}</span>
                      </div>
                      <div className="context-source">
                        {c.source} {c.page ? `(Page ${c.page})` : ''}
                      </div>
                    </summary>
                    <div className="context-content">
                      <pre className="context-text">{c.text}</pre>
                    </div>
                  </details>
                ))
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
