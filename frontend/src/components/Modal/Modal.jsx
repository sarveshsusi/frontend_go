import { X } from "lucide-react";

/**
 * ✅ Responsive Modal Component
 * Works great for PWA on all screen sizes
 */
export default function Modal({ isOpen, title, message, type = "info", onClose, onConfirm, confirmText = "OK", showCancel = false, cancelText = "Cancel" }) {
  if (!isOpen) return null;

  // Icon and color based on type
  const config = {
    info: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", iconColor: "text-blue-600" },
    success: { bg: "bg-green-50", border: "border-green-200", text: "text-green-700", iconColor: "text-green-600" },
    error: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", iconColor: "text-red-600" },
    warning: { bg: "bg-yellow-50", border: "border-yellow-200", text: "text-yellow-700", iconColor: "text-yellow-600" },
  };

  const style = config[type] || config.info;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className={`${style.bg} border ${style.border} rounded-lg shadow-lg max-w-sm w-full p-6 sm:p-8`}>
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <h2 className={`text-lg sm:text-xl font-semibold ${style.text}`}>
            {title}
          </h2>
          <button
            onClick={onClose}
            className={`${style.iconColor} hover:opacity-70 transition-opacity p-1`}
          >
            <X className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>

        {/* Message */}
        {typeof message === "string" && message.includes("<") ? (
          <div
            className={`text-sm sm:text-base ${style.text} mb-6 overflow-wrap break-word`}
            dangerouslySetInnerHTML={{ __html: message }}
          />
        ) : (
          <p className={`text-sm sm:text-base ${style.text} mb-6 overflow-wrap break-word`}>
            {message}
          </p>
        )}

        {/* Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4">
          {showCancel && (
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 sm:py-3 border border-gray-300 text-gray-700 text-sm sm:text-base font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              {cancelText}
            </button>
          )}
          <button
            onClick={onConfirm}
            className={`flex-1 px-4 py-2 sm:py-3 text-white text-sm sm:text-base font-medium rounded-lg transition-colors ${
              type === "error"
                ? "bg-red-600 hover:bg-red-700"
                : type === "warning"
                ? "bg-yellow-600 hover:bg-yellow-700"
                : type === "success"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
