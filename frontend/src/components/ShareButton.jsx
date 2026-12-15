import { useState, useEffect } from 'react';

const ShareButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [shareLink, setShareLink] = useState('Loading link...');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIP = async () => {
      try {
        const response = await fetch('/api/network-ip');
        const data = await response.json();
        console.log('Fetched server network info:', data);
        if (data && data.shareLink) {
          if (data.shareLink.includes('127.0.0.1') || data.shareLink.includes('localhost')) {
            setShareLink('Error: Could not retrieve Wi-Fi IP');
          } else {
            setShareLink(data.shareLink);
          }
        } else {
          throw new Error('No valid link in response');
        }
      } catch (err) {
        console.error('Failed to fetch API network IP:', err);
        const host = window.location.hostname;
        if (host === 'localhost' || host === '127.0.0.1') {
          setShareLink('Error: Could not retrieve Wi-Fi IP');
        } else {
          setShareLink(`${window.location.protocol}//${host}:5173`);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchIP();
  }, []);

  const openShareModal = () => {
    setIsOpen(true);
    setCopied(false);
  };

  const closeModal = () => {
    setIsOpen(false);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!shareLink || shareLink === 'Loading link...') return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  return (
    <>
      <div className="fixed top-4 right-4 z-40">
        <button
          onClick={openShareModal}
          className="bg-telegram-blue hover:bg-telegram-blue-dark text-white px-4 py-2 rounded-lg shadow-md transition-colors font-medium text-sm flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
          Share Link
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6 text-center transform transition-all animate-slideIn">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              Share With Local Network
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
              Share this link with anyone on the same WiFi
            </p>

            <div className="mb-6">
              <input
                type="text"
                readOnly
                value={shareLink}
                className="w-full text-center font-mono text-sm md:text-lg rounded-lg p-4 outline-none border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-telegram-blue dark:text-telegram-blue-light"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={closeModal}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg transition-colors font-medium"
              >
                Close
              </button>
              <button
                onClick={handleCopy}
                disabled={loading || shareLink === 'Loading link...'}
                className={`flex-1 px-4 py-2 rounded-lg text-white font-medium flex items-center justify-center gap-2 transition-colors ${
                  copied 
                    ? 'bg-green-500 hover:bg-green-600' 
                    : 'bg-telegram-blue hover:bg-telegram-blue-dark'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {copied ? (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Copied!
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ShareButton;
