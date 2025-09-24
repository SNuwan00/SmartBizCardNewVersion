import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';

function QRGenerator({ url, qrOptions, onBack, onCreateNew, onHome }) {
  const {
    qrType = 'standard',
    dotColor = '#000000',
    backgroundColor = '#FFFFFF',
    includeMargin = true,
    logoImage = null,
    // New gradient options
    useGradientDot = false,
    dotGradientColor1 = '#000000',
    dotGradientColor2 = '#333333',
    useGradientBackground = false,
    bgGradientColor1 = '#FFFFFF',
    bgGradientColor2 = '#F8F9FA'
  } = qrOptions || {};

  const [effectiveQrType, setEffectiveQrType] = useState(qrType);
  const [copyUrlSuccess, setCopyUrlSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [qrSize, setQrSize] = useState(256);

  // Set responsive QR size
  useEffect(() => {
    const updateSize = () => {
      const screenWidth = window.innerWidth;
      if (screenWidth < 480) {
        setQrSize(200);
      } else if (screenWidth < 640) {
        setQrSize(240);
      } else {
        setQrSize(256);
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Debug and validate URL
  useEffect(() => {
    console.log('QRGenerator received URL:', url);
    console.log('QRGenerator received options:', qrOptions);
    
    if (!url) {
      setError('No URL provided for QR code generation');
      return;
    }
    
    // Validate URL format
    try {
      new URL(url);
      setError(null);
    } catch (e) {
      setError('Invalid URL format provided');
      return;
    }
  }, [url, qrOptions]);

  // Set effective QR type
  useEffect(() => {
    if (qrType === 'logo' && !logoImage) {
      setEffectiveQrType('standard');
    } else {
      setEffectiveQrType(qrType);
    }
  }, [qrType, logoImage]);

  // Force document to be scrollable
  useEffect(() => {
    const originalStyle = document.body.style.cssText;
    document.body.style.overflow = 'auto';
    document.body.style.height = 'auto';
    document.documentElement.style.overflow = 'auto';
    document.documentElement.style.height = 'auto';
    
    return () => {
      document.body.style.cssText = originalStyle;
    };
  }, []);

  const handleDownloadQR = async () => {
    if (error) {
      alert('Cannot download QR code due to validation errors. Please fix the issues first.');
      return;
    }

    try {
      const qrCodeElement = document.getElementById('qr-code-container');
      
      if (!qrCodeElement) {
        setError('QR code element not found. Please refresh and try again.');
        return;
      }

      // Create a temporary canvas with better quality
      const canvas = await html2canvas(qrCodeElement, { 
        scale: 4, // Higher quality
        useCORS: true,
        allowTaint: true,
        backgroundColor: useGradientBackground ? null : (backgroundColor || '#FFFFFF'),
        width: qrSize + 40, // Add padding
        height: qrSize + 40,
        logging: false
      });
      
      // Download the image
      const link = document.createElement('a');
      link.download = `qrcode-${effectiveQrType}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Show success message
      alert('QR Code downloaded successfully!');
    } catch (err) {
      console.error('Download failed:', err);
      setError('Failed to download QR code. Please try again.');
    }
  };

  const handleCopyUrl = async () => {
    if (error) {
      setError('Cannot copy URL due to validation errors.');
      return;
    }

    try {
      if (!navigator.clipboard) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } else {
        await navigator.clipboard.writeText(url);
      }
      
      setCopyUrlSuccess(true);
      setTimeout(() => setCopyUrlSuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy URL:', err);
      setError('Failed to copy URL. Please copy manually from the address bar.');
    }
  };

  // Get QR code options
  const getQROptions = () => {
    const baseOptions = {
      value: url,
      size: qrSize,
      bgColor: useGradientBackground ? 'transparent' : backgroundColor,
      fgColor: useGradientDot ? 'url(#qrGradient)' : dotColor,
      level: "H",
      includeMargin: includeMargin,
    };

    // Add logo if available
    if (effectiveQrType === 'logo' && logoImage) {
      return {
        ...baseOptions,
        imageSettings: {
          src: logoImage,
          x: undefined,
          y: undefined,
          height: qrSize * 0.2,
          width: qrSize * 0.2,
          excavate: true,
        }
      };
    }

    return baseOptions;
  };

  // Get container style
  const getQRContainerStyle = () => {
    let style = { 
      width: 'fit-content',
      padding: '20px',
      borderRadius: '12px',
      background: useGradientBackground 
        ? `linear-gradient(135deg, ${bgGradientColor1}, ${bgGradientColor2})`
        : backgroundColor,
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
    };
    
    return style;
  };

  const getQRDescription = () => {
    switch(effectiveQrType) {
      case 'standard':
        return "Standard square-module QR code with classic styling";
      case 'dots':
        return "Circular modules for a softer, modern appearance";
      case 'logo':
        return "QR code with embedded logo in the center";
      case 'colored':
        return "Custom colored QR code with enhanced contrast";
      case 'rounded':
        return "QR code with rounded corners for a modern look";
      case 'micro':
        return "Compact QR code optimized for limited space";
      default:
        return "Custom styled QR code";
    }
  };

  if (!url) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-red-100">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg">
          <i className="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
          <h2 className="text-xl font-bold text-gray-800 mb-2">No URL Provided</h2>
          <p className="text-gray-600 mb-4">Unable to generate QR code without a valid URL.</p>
          <button
            onClick={onBack}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 sm:p-8">
            <div className="text-center">
              {/* Success Icon */}
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6">
                <i className="fas fa-check text-2xl text-green-600"></i>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Your Landing Page Is Ready!
              </h2>
              <p className="text-gray-600 mb-6">
                Your landing page has been successfully created and is now live.
              </p>
              
              {/* Error Display */}
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center">
                    <i className="fas fa-exclamation-triangle text-red-600 mr-2"></i>
                    <span className="text-red-800">{error}</span>
                  </div>
                </div>
              )}
              
              <p className="text-sm text-blue-600 mb-6">
                <span className="font-medium">{effectiveQrType.charAt(0).toUpperCase() + effectiveQrType.slice(1)} QR Code:</span> {getQRDescription()}
                {useGradientDot && <span className="ml-2 text-purple-600">• Gradient Colors</span>}
                {useGradientBackground && <span className="ml-2 text-indigo-600">• Gradient Background</span>}
              </p>

              {/* QR Code Display */}
              {!error && (
                <div className="mb-6 flex justify-center">
                  <div 
                    id="qr-code-container"
                    style={getQRContainerStyle()}
                    className={`qr-${effectiveQrType} relative`}
                  >
                    {/* SVG Gradient Definition */}
                    {useGradientDot && (
                      <svg width="0" height="0" style={{ position: 'absolute' }}>
                        <defs>
                          <linearGradient id="qrGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={dotGradientColor1} />
                            <stop offset="100%" stopColor={dotGradientColor2} />
                          </linearGradient>
                        </defs>
                      </svg>
                    )}
                    
                    <QRCodeSVG {...getQROptions()} />
                  </div>
                </div>
              )}

              {/* URL Display */}
              <div className="mb-6">
                <div className="flex items-center justify-center bg-gray-50 rounded-lg p-3">
                  <a 
                    href={url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 break-all hover:underline flex-1 text-center text-sm"
                  >
                    {url}
                  </a>
                  <button
                    onClick={handleCopyUrl}
                    className={`ml-3 px-3 py-1 rounded transition-all duration-200 flex items-center text-sm ${
                      copyUrlSuccess 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}
                    title="Copy URL"
                  >
                    <i className={`fas ${copyUrlSuccess ? 'fa-check' : 'fa-copy'} text-sm`}></i>
                    <span className="ml-1 hidden sm:inline">
                      {copyUrlSuccess ? 'Copied!' : 'Copy'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={handleDownloadQR}
                  disabled={!!error}
                  className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className="fas fa-download mr-2"></i>
                  Download QR Code
                </button>
                
                <button
                  onClick={onBack}
                  className="w-full px-4 py-3 bg-gray-200 text-gray-800 rounded-lg shadow hover:bg-gray-300 transition-all duration-300 flex items-center justify-center"
                >
                  <i className="fas fa-arrow-left mr-2"></i>
                  Back to Options
                </button>
              </div>

              {/* Navigation Buttons */}
              {(onCreateNew || onHome) && (
                <div className="flex gap-3 mt-4 pt-4 border-t">
                  {onCreateNew && (
                    <button
                      onClick={onCreateNew}
                      className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition-all duration-300 flex items-center justify-center"
                    >
                      <i className="fas fa-plus mr-2"></i>
                      Create New
                    </button>
                  )}
                  
                  {onHome && (
                    <button
                      onClick={onHome}
                      className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg shadow hover:bg-purple-700 transition-all duration-300 flex items-center justify-center"
                    >
                      <i className="fas fa-home mr-2"></i>
                      Home
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-4 text-center text-gray-500 text-sm">
          <p>Share this QR code with your customers or on social media</p>
        </div>
      </div>

      {/* Custom Styles */}
      <style jsx global>{`
        .qr-dots svg rect {
          rx: 50% !important;
          ry: 50% !important;
        }
        
        .qr-rounded svg {
          border-radius: 12px;
          overflow: hidden;
        }
        
        .qr-rounded svg rect {
          rx: 3px !important;
          ry: 3px !important;
        }
        
        .qr-colored svg {
          filter: contrast(1.15) brightness(1.05) saturate(1.1);
        }
        
        .qr-logo svg {
          border-radius: 8px;
        }
        
        .qr-container:hover {
          transform: scale(1.02);
          transition: transform 0.3s ease;
        }
      `}</style>
    </div>
  );
}

export default QRGenerator;