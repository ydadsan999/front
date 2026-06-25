import React, { useState, useEffect, useRef } from 'react';
import { UserCircle } from 'lucide-react';

const LoginPage = ({ onLogin }) => {
  const [input, setInput] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      onLogin(input);
      setInput('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-12 w-full max-w-2xl">
        <div className="text-center">
          <UserCircle className="mx-auto mb-6 text-[#112140]" size={80} />
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Frontline Inventory System</h1>
          <div className="bg-gradient-to-r from-[#112140] to-[#303640] text-white rounded-lg p-8 mt-8">
            <p className="text-2xl font-semibold mb-2">Please scan your Employee card</p>
            <p className="text-sm text-indigo-100">Press Enter to continue with guest</p>
            {input && (
              <div className="bg-white bg-opacity-20 rounded-lg p-4 mt-6 backdrop-blur-sm">
                <p className="text-sm font-semibold mb-1">Scanning...</p>
                <p className="text-3xl font-mono">{input}</p>
              </div>
            )}
          </div>
        </div>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          onBlur={(e) => e.target.focus()}
          className="absolute opacity-0 pointer-events-none"
          autoFocus
          tabIndex={-1}
        />
      </div>
    </div>
  );
};

export default LoginPage;
