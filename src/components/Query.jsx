import React, { useState } from 'react';
import './Query.css';

export default function Query({ onQuery, disabled, isLoading }) {
  const [q, setQ] = useState('What was the total revenue in 2023?');
  const [k, setK] = useState(5);

  return (
    <div className={`query-container ${disabled ? 'disabled' : ''}`}>
      <div className="query-input-group">
        <label htmlFor="question-input" className="query-label">
          Ask a Question
        </label>
        <textarea
          id="question-input"
          value={q}
          onChange={e => setQ(e.target.value)}
          className="question-input"
          placeholder="Ask a question about your documents..."
          rows="3"
          disabled={disabled}
        />
      </div>

      <div className="query-controls">
        <div className="topk-control">
          <label htmlFor="topk-input" className="topk-label">
            Results Count
          </label>
          <select
            id="topk-input"
            value={k}
            onChange={e => setK(parseInt(e.target.value || 5))}
            className="topk-select"
            disabled={disabled}
          >
            <option value={2}>2 Results</option>
            <option value={3}>3 Results</option>
            <option value={5}>5 Results</option>
            <option value={7}>7 Results</option>
            <option value={10}>10 Results</option>
          </select>
        </div>

        <button
          className={`query-button ${(!q?.trim() || disabled) ? 'disabled' : ''}`}
          onClick={() => onQuery(q, k)}
          disabled={disabled || !q?.trim() || isLoading}
        >
          {isLoading ? (
            <>
              <div className="spinner"></div>
              Searching...
            </>
          ) : (
            <>🔍 Retrieve & Answer</>
          )}
        </button>
      </div>

      {disabled && (
        <div className="disabled-message">
          <div className="disabled-icon">📤</div>
          <p>Please upload and process documents first</p>
        </div>
      )}
    </div>
  );
}
