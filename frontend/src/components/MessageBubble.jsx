import { format } from 'date-fns';
import { FiCheck, FiCheckCircle } from 'react-icons/fi';

const MessageBubble = ({ message, isOwn }) => {
  const displayText = message.decryptedText || message.text || '';
  const hasFile = !!message.fileUrl;

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
          isOwn
            ? 'bg-telegram-blue text-white rounded-br-sm'
            : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-sm'
        }`}
      >
        {hasFile && message.fileType === 'image' && (
          <div className="mb-2">
            <img src={message.fileUrl} alt="Attachment" className="max-w-full rounded-lg" style={{ maxHeight: '250px' }} />
          </div>
        )}
        {hasFile && message.fileType === 'pdf' && (
          <div className="mb-2">
            <a 
              href={message.fileUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-sm underline opacity-90 hover:opacity-100"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
              <span>View PDF Document</span>
            </a>
          </div>
        )}
        {displayText && <p className="text-sm whitespace-pre-wrap break-words">{displayText}</p>}
        <div className={`flex items-center justify-end mt-1 space-x-1 ${
          isOwn ? 'text-white text-opacity-70' : 'text-gray-500 dark:text-gray-400'
        }`}>
          <span className="text-xs">
            {format(new Date(message.createdAt), 'HH:mm')}
          </span>
          {isOwn && (
            <span>
              {message.seen ? (
                <FiCheckCircle className="w-4 h-4 text-blue-300" />
              ) : message.delivered ? (
                <FiCheckCircle className="w-4 h-4" />
              ) : (
                <FiCheck className="w-4 h-4" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
