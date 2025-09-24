import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import '@fortawesome/fontawesome-free/css/all.min.css';
import QRTypeSelector from './QRTypeSelector';
import QRGenerator from './QRGenerator';
import Login from './components/Login';
import Register from './components/Register';

// Enhanced templates collection with more options as requested (8-10)
const templates = [
  {
    id: 1,
    name: 'Minimal',
    primaryColor: '#ffffff',
    textColor: '#1f2937',
    buttonTextColor: '#ffffff',
    buttonColor: '#6366f1',
    description: 'Clean and minimalist design',
    premium: false,
    fontFamily: "'Arial', sans-serif",
    buttonStyle: 'rounded' // rounded, pill, square
  },
  {
    id: 2,
    name: 'Dark Pro',
    primaryColor: '#1f2937',
    textColor: '#f9fafb',
    buttonTextColor: '#1f2937',
    buttonColor: '#10b981',
    description: 'Professional dark theme',
    premium: true,
    fontFamily: "'Montserrat', sans-serif",
    buttonStyle: 'pill'
  },
  {
    id: 3,
    name: 'Ocean Blue',
    primaryColor: '#0ea5e9',
    textColor: '#ffffff',
    buttonTextColor: '#0ea5e9',
    buttonColor: '#ffffff',
    description: 'Refreshing blue gradient',
    premium: false,
    fontFamily: "'Roboto', sans-serif",
    buttonStyle: 'rounded'
  },
  {
    id: 4,
    name: 'Sunset Orange',
    primaryColor: '#f97316',
    textColor: '#ffffff',
    buttonTextColor: '#f97316',
    buttonColor: '#ffffff',
    description: 'Warm orange sunset vibes',
    premium: true,
    fontFamily: "'Poppins', sans-serif",
    buttonStyle: 'pill'
  },
  {
    id: 5,
    name: 'Forest Green',
    primaryColor: '#047857',
    textColor: '#f0fdf4',
    buttonTextColor: '#047857',
    buttonColor: '#ecfdf5',
    description: 'Natural and calming forest theme',
    premium: false,
    fontFamily: "'Lato', sans-serif",
    buttonStyle: 'square'
  },
  {
    id: 6,
    name: 'Royal Purple',
    primaryColor: '#7e22ce',
    textColor: '#faf5ff',
    buttonTextColor: '#ffffff',
    buttonColor: '#a855f7',
    description: 'Luxurious purple gradient',
    premium: true,
    fontFamily: "'Raleway', sans-serif",
    buttonStyle: 'rounded'
  },
  {
    id: 7,
    name: 'Elegant Black',
    primaryColor: '#111111',
    textColor: '#f5f5f5',
    buttonTextColor: '#111111',
    buttonColor: '#f5f5f5',
    description: 'Classic black and white elegance',
    premium: true,
    fontFamily: "'Playfair Display', serif",
    buttonStyle: 'square'
  },
  {
    id: 8,
    name: 'Soft Pastel',
    primaryColor: '#f9e6fe',
    textColor: '#4a2258',
    buttonTextColor: '#ffffff',
    buttonColor: '#9333ea',
    description: 'Soft pastel color palette',
    premium: false,
    fontFamily: "'Quicksand', sans-serif",
    buttonStyle: 'pill'
  }
];

// Font options
const fontOptions = [
  { name: 'Arial', value: "'Arial', sans-serif", sample: "Aa" },
  { name: 'Montserrat', value: "'Montserrat', sans-serif", sample: "Aa" },
  { name: 'Roboto', value: "'Roboto', sans-serif", sample: "Aa" },
  { name: 'Poppins', value: "'Poppins', sans-serif", sample: "Aa" },
  { name: 'Lato', value: "'Lato', sans-serif", sample: "Aa" },
  { name: 'Raleway', value: "'Raleway', sans-serif", sample: "Aa" }
];

// Button style options
const buttonStyleOptions = [
  { name: 'Rounded', value: 'rounded', borderRadius: '8px' },
  { name: 'Pill', value: 'pill', borderRadius: '50px' },
  { name: 'Square', value: 'square', borderRadius: '0px' }
];

const socialIconOptions = [
  { name: 'Facebook', value: 'fab fa-facebook-f', color: '#1877f2' },
  { name: 'Twitter', value: 'fab fa-twitter', color: '#1da1f2' },
  { name: 'Instagram', value: 'fab fa-instagram', color: '#e4405f' },
  { name: 'LinkedIn', value: 'fab fa-linkedin-in', color: '#0077b5' },
  { name: 'YouTube', value: 'fab fa-youtube', color: '#ff0000' },
  { name: 'WhatsApp', value: 'fab fa-whatsapp', color: '#25d366' },
  { name: 'Email', value: 'fas fa-envelope', color: '#ea4335' },
  { name: 'Phone', value: 'fas fa-phone', color: '#34a853' },
  { name: 'Website', value: 'fas fa-globe', color: '#4285f4' },
  { name: 'External Link', value: 'fas fa-external-link-alt', color: '#6c757d' }
];

// Sample/Default data
const sampleData = {
  businessName: 'Your Business Name',
  intro: 'Your introduction text goes here',
  pageName: 'your-business-page',
  links: [
    { text: 'Example Link', url: 'https://example.com', icon: 'fas fa-external-link-alt' }
  ],
  logoUrl: null
};

function App() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [authView, setAuthView] = useState('login');
  const [authLoading, setAuthLoading] = useState(true);

  // Form state - Initialize with empty values
  const [businessName, setBusinessName] = useState('');
  const [intro, setIntro] = useState('');
  const [links, setLinks] = useState([{ text: '', url: '', icon: 'fas fa-external-link-alt' }]);
  const [color, setColor] = useState('#ffffff');
  const [ptColor, setPTColor] = useState('#1f2937');
  const [btColor, setBTColor] = useState('#ffffff');
  const [bColor, setBColor] = useState('#6366f1');
  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [pageName, setPageName] = useState('');
  const [template, setTemplate] = useState(templates[0]);
  
  // Enhanced UI state variables
  const [fontFamily, setFontFamily] = useState(fontOptions[0].value);
  const [buttonStyle, setButtonStyle] = useState(buttonStyleOptions[0]);
  const [activeTab, setActiveTab] = useState('basic'); // 'basic', 'appearance', 'links'
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showFontsPanel, setShowFontsPanel] = useState(false);

  // UI state
  const [successUrl, setSuccessUrl] = useState(null);
  const [showQRSelector, setShowQRSelector] = useState(false);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [qrOptions, setQrOptions] = useState(null);
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Get display values - use sample data when user input is empty
  const getDisplayBusinessName = () => businessName.trim() || sampleData.businessName;
  const getDisplayIntro = () => intro.trim() || sampleData.intro;
  const getDisplayPageName = () => pageName.trim() || sampleData.pageName;
  const getDisplayLogo = () => logoPreview || sampleData.logoUrl;
  
  const getDisplayLinks = () => {
    const userLinks = links.filter(link => link.text.trim() && link.url.trim());
    return userLinks.length > 0 ? userLinks : sampleData.links;
  };

  // Check for existing authentication on app load
  useEffect(() => {
    const checkAuth = () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      
      if (storedToken && storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(userData);
          setIsAuthenticated(true);
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        } catch (error) {
          console.error('Error parsing stored user data:', error);
          handleLogout();
        }
      }
      setAuthLoading(false);
    };

    checkAuth();
  }, []);

  // Google Fonts loader
  useEffect(() => {
    const loadFonts = async () => {
      const fontLinks = fontOptions.map(font => {
        const link = document.createElement('link');
        link.href = `https://fonts.googleapis.com/css2?family=${font.name.replace(/ /g, '+')}:wght@400;700&display=swap`;
        link.rel = 'stylesheet';
        return link;
      });
      
      fontLinks.forEach(link => document.head.appendChild(link));
      
      // Cleanup function to remove links on unmount
      return () => {
        fontLinks.forEach(link => document.head.removeChild(link));
      };
    };

    loadFonts();
  }, []);

  // Handle login
  const handleLogin = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    setIsAuthenticated(true);
    axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    delete axios.defaults.headers.common['Authorization'];
    
    // Reset app state
    setBusinessName('');
    setIntro('');
    setLinks([{ text: '', url: '', icon: 'fas fa-external-link-alt' }]);
    setColor('#ffffff');
    setPTColor('#1f2937');
    setBTColor('#ffffff');
    setBColor('#6366f1');
    setLogo(null);
    setLogoPreview(null);
    setPageName('');
    setSuccessUrl(null);
    setShowQRSelector(false);
    setShowQRGenerator(false);
    setQrOptions(null);
  };

  // Handle font selection
  const handleFontSelect = (font) => {
    setFontFamily(font.value);
  };

  // Handle button style selection
  const handleButtonStyleSelect = (style) => {
    setButtonStyle(style);
  };

  // Template selection with Pro modal
  const handleTemplateSelect = (selectedTemplate) => {
    if (selectedTemplate.premium) {
      setPendingTemplate(selectedTemplate);
      setIsProModalOpen(true);
    } else {
      setTemplate(selectedTemplate);
      setColor(selectedTemplate.primaryColor);
      setPTColor(selectedTemplate.textColor);
      setBTColor(selectedTemplate.buttonTextColor);
      setBColor(selectedTemplate.buttonColor);
    }
  };

  // Pro modal handlers
  const handleGetPro = () => {
    setIsProModalOpen(false);
    if (pendingTemplate) {
      setTemplate(pendingTemplate);
      setColor(pendingTemplate.primaryColor);
      setPTColor(pendingTemplate.textColor);
      setBTColor(pendingTemplate.buttonTextColor);
      setBColor(pendingTemplate.buttonColor);
      setPendingTemplate(null);
    }
  };

  const handleClosePro = () => {
    setIsProModalOpen(false);
    setPendingTemplate(null);
  };

  // Toggle dark/light mode
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  // Toggle full preview
  const toggleFullPreview = () => {
    setShowFullPreview(!showFullPreview);
  };

  // Form validation
  const validateForm = () => {
    const errors = {};
    
    if (!businessName.trim()) {
      errors.businessName = 'Business name is required';
    }
    if (!intro.trim()) {
      errors.intro = 'Introduction is required';
    }
    if (!pageName.trim()) {
      errors.pageName = 'Page name is required';
    }

    const validLinks = links.filter(link => link.text.trim() && link.url.trim());
    if (validLinks.length === 0) {
      errors.links = 'At least one link is required';
    } else {
      validLinks.forEach((link, index) => {
        if (!isValidUrl(link.url)) {
          errors[`linkUrl${index}`] = `"${link.text}" has an invalid URL format. Please use http:// or https://`;
        }
      });
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const isValidUrl = (string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const checkPageNameExists = async (name) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
      const response = await fetch(`${apiUrl}/check-page-name/${encodeURIComponent(name)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data.exists;
    } catch (error) {
      console.error('Error checking page name:', error);
      return false;
    }
  };

  // Save landing page
  const handleSave = async () => {
    if (!validateForm()) return;
    
    const pageExists = await checkPageNameExists(pageName.trim());
    if (pageExists) {
      alert('A page with this name already exists. Please choose a different name.');
      return;
    }
    
    const validLinks = links.filter(link => link.text.trim() && link.url.trim());
    
    const formData = new FormData();
    formData.append('name', pageName.trim());
    formData.append('businessName', businessName.trim());
    formData.append('intro', intro.trim());
    formData.append('links', JSON.stringify(validLinks));
    formData.append('color', color);
    formData.append('ptColor', ptColor);
    formData.append('btColor', btColor);
    formData.append('bColor', bColor);
    formData.append('template', template.name);
    formData.append('fontFamily', fontFamily);
    formData.append('buttonStyle', buttonStyle.value);
    if (logo) formData.append('logo', logo);

    try {
      setIsSaving(true);
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
      const res = await axios.post(`${apiUrl}/save-landing`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`,
        },
        timeout: 30000,
        withCredentials: true,
      });
      
      setSuccessUrl(res.data.url);
      setShowQRSelector(true);
      setSaveSuccess(true);
    } catch (error) {
      console.error('Error details:', error);
      if (error.response?.status === 401) {
        alert('Your session has expired. Please log in again.');
        handleLogout();
      } else if (error.response) {
        alert(`Error: ${error.response.data?.error || 'Server error'}`);
      } else if (error.request) {
        alert('Network error: Unable to connect to server. Please check your connection and try again.');
      } else {
        alert(`Error: ${error.message}`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Link management
  const addLink = () => {
    setLinks([...links, { text: '', url: '', icon: 'fas fa-external-link-alt' }]);
  };

  const removeLink = (index) => {
    if (links.length > 1) {
      const newLinks = links.filter((_, i) => i !== index);
      setLinks(newLinks);
    }
  };

  const updateLink = (index, field, value) => {
    const newLinks = [...links];
    newLinks[index][field] = value;
    setLinks(newLinks);
  };

  // Logo handling
  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Logo file size must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        return;
      }
      setLogo(file);
      const reader = new FileReader();
      reader.onload = (e) => setLogoPreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  // QR handling
  const handleQROptionsSelected = (options) => {
    setQrOptions(options);
    setShowQRGenerator(true);
  };

  const handleBackToQRSelector = () => {
    setShowQRGenerator(false);
  };

  const handleBackToEditor = () => {
    setShowQRSelector(false);
  };

  const handleCreateNew = () => {
    setBusinessName('');
    setIntro('');
    setLinks([{ text: '', url: '', icon: 'fas fa-external-link-alt' }]);
    setLogo(null);
    setLogoPreview(null);
    setPageName('');
    setSuccessUrl(null);
    setShowQRSelector(false);
    setShowQRGenerator(false);
    setQrOptions(null);
  };

  const handleGoHome = () => {
    handleCreateNew();
  };

  // Show loading screen while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center">
            <i className="fas fa-spinner fa-spin text-2xl text-white"></i>
          </div>
          <h2 className="text-xl font-bold text-white">Loading SmartBiz Card</h2>
          <p className="text-gray-400 mt-2">Please wait...</p>
        </div>
      </div>
    );
  }

  // Show authentication screens if not logged in
  if (!isAuthenticated) {
    if (authView === 'register') {
      return (
        <Register
          onLogin={handleLogin}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }
    
    return (
      <Login
        onLogin={handleLogin}
        onSwitchToRegister={() => setAuthView('register')}
      />
    );
  }

  // Full preview modal
  const FullPreviewModal = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90 backdrop-blur-sm">
      <div className="max-w-lg w-full p-6">
        <div className="bg-white rounded-xl overflow-hidden" style={{ backgroundColor: color }}>
          <div className="px-8 py-12 text-center" style={{ 
            color: ptColor,
            fontFamily: fontFamily 
          }}>
            {/* Logo */}
            {getDisplayLogo() && (
              <img 
                src={getDisplayLogo()} 
                alt="Business Logo" 
                className="w-24 h-24 mx-auto mb-6 rounded-full object-cover shadow-lg"
              />
            )}
            
            {/* Business Name */}
            <h1 className="text-3xl font-bold mb-4">
              {getDisplayBusinessName()}
            </h1>
            
            {/* Intro */}
            <p className="text-lg mb-8 opacity-90 leading-relaxed">
              {getDisplayIntro()}
            </p>
            
            {/* Links */}
            <div className="space-y-4 max-w-md mx-auto">
              {getDisplayLinks().map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center space-x-3 py-4 px-6 w-full transition-all duration-300 transform hover:scale-105 shadow-md text-base"
                  style={{ 
                    backgroundColor: bColor, 
                    color: btColor,
                    borderRadius: buttonStyle.borderRadius
                  }}
                >
                  <i className={`${link.icon} text-lg`}></i>
                  <span className="font-medium">{link.text}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-8 flex justify-center">
          <button 
            onClick={toggleFullPreview}
            className="px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-700"
          >
            <i className="fas fa-times mr-2"></i>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );

  // Main app content
  return (
    <>
      {showQRGenerator ? (
        <QRGenerator 
          url={successUrl} 
          qrOptions={qrOptions} 
          onBack={handleBackToQRSelector}
          onCreateNew={handleCreateNew}
          onHome={handleGoHome}
        />
      ) : showQRSelector ? (
        <QRTypeSelector 
          url={successUrl} 
          onNext={handleQROptionsSelected} 
          onBack={handleBackToEditor} 
        />
      ) : (
        <div className="min-h-screen bg-gray-900 text-white">
          {/* Header */}
          <div className="border-b border-gray-700 bg-gray-800/50 backdrop-blur-sm">
            <div className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                  <i className="fas fa-rocket text-white text-sm"></i>
                </div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  SmartBiz Card Generator
                </h1>
              </div>
              
              <div className="flex items-center space-x-4">
                <button 
                  onClick={toggleDarkMode}
                  className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  <i className={`fas fa-${isDarkMode ? 'moon' : 'sun'} mr-2`}></i>
                  {isDarkMode ? 'Dark' : 'Light'}
                </button>
                <button 
                  onClick={toggleFullPreview}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <i className="fas fa-expand-alt mr-2"></i>
                  Full Preview
                </button>
                <button className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                  <i className="fas fa-star mr-2"></i>
                  Pro
                </button>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex h-screen">
            {/* Left Panel - Form */}
            <div className="w-1/2 bg-gray-800 p-6 overflow-y-auto">
              {/* Tabs Navigation */}
              <div className="flex border-b border-gray-700 mb-6">
                <button
                  onClick={() => setActiveTab('basic')}
                  className={`px-4 py-2 font-medium text-sm ${activeTab === 'basic' 
                    ? 'text-blue-400 border-b-2 border-blue-400' 
                    : 'text-gray-400 hover:text-gray-300'}`}
                >
                  Basic Info
                </button>
                <button
                  onClick={() => setActiveTab('appearance')}
                  className={`px-4 py-2 font-medium text-sm ${activeTab === 'appearance' 
                    ? 'text-blue-400 border-b-2 border-blue-400' 
                    : 'text-gray-400 hover:text-gray-300'}`}
                >
                  Appearance
                </button>
                <button
                  onClick={() => setActiveTab('links')}
                  className={`px-4 py-2 font-medium text-sm ${activeTab === 'links' 
                    ? 'text-blue-400 border-b-2 border-blue-400' 
                    : 'text-gray-400 hover:text-gray-300'}`}
                >
                  Links
                </button>
              </div>

              <div className="space-y-6">
                {/* Basic Info Tab */}
                {activeTab === 'basic' && (
                  <>
                    {/* Business Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Business Name
                      </label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your business name"
                      />
                      {formErrors.businessName && (
                        <p className="mt-1 text-xs text-red-400">{formErrors.businessName}</p>
                      )}
                    </div>

                    {/* Business Description */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Tell visitors about your business...
                      </label>
                      <textarea
                        value={intro}
                        onChange={(e) => setIntro(e.target.value)}
                        rows="4"
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Tell visitors about your business..."
                      />
                      {formErrors.intro && (
                        <p className="mt-1 text-xs text-red-400">{formErrors.intro}</p>
                      )}
                    </div>

                    {/* Logo Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Logo Upload
                      </label>
                      <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center hover:border-gray-500 transition-colors">
                        <div className="flex flex-col items-center">
                          <i className="fas fa-cloud-upload-alt text-4xl text-gray-500 mb-4"></i>
                          <p className="text-gray-400 mb-2">Click or drag to upload logo</p>
                          <p className="text-xs text-gray-500">PNG, JPG, JPEG up to 10MB</p>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoChange}
                            className="hidden"
                            id="logo-upload"
                          />
                          <label
                            htmlFor="logo-upload"
                            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors"
                          >
                            Choose File
                          </label>
                        </div>
                      </div>
                      {logoPreview && (
                        <div className="mt-4 flex justify-center">
                          <img src={logoPreview} alt="Logo preview" className="w-20 h-20 object-cover rounded-lg border border-gray-600" />
                        </div>
                      )}
                    </div>

                    {/* Page Name (URL) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Page Name (URL)
                      </label>
                      <input
                        type="text"
                        value={pageName}
                        onChange={(e) => setPageName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="my-business-page"
                      />
                      <p className="text-xs text-gray-500 mt-1">This will be your page URL</p>
                      {formErrors.pageName && (
                        <p className="mt-1 text-xs text-red-400">{formErrors.pageName}</p>
                      )}
                    </div>
                  </>
                )}

                {/* Appearance Tab */}
                {activeTab === 'appearance' && (
                  <>
                    {/* Templates */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-4">Choose Template</label>
                      <div className="grid grid-cols-2 gap-4">
                        {templates.map((tmpl) => (
                          <div
                            key={tmpl.id}
                            onClick={() => handleTemplateSelect(tmpl)}
                            className={`cursor-pointer rounded-lg border-2 transition-all duration-300 transform hover:scale-105 ${
                              template.id === tmpl.id ? 'border-blue-500 shadow-lg shadow-blue-500/25' : 'border-gray-600 hover:border-gray-500'
                            }`}
                          >
                            <div
                              className="h-20 rounded-t-lg flex items-center justify-center font-medium relative transition-all duration-300"
                              style={{ backgroundColor: tmpl.primaryColor, color: tmpl.textColor }}
                            >
                              <span>{tmpl.name}</span>
                              {tmpl.premium && (
                                <div className="absolute top-2 right-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-yellow-900 px-2 py-1 rounded text-xs font-bold">
                                  PRO
                                </div>
                              )}
                            </div>
                            <div className="p-3 text-xs text-gray-400 bg-gray-700 rounded-b-lg">
                              {tmpl.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Font Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-3">
                        Select Font
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {fontOptions.map((font) => (
                          <button
                            key={font.name}
                            onClick={() => handleFontSelect(font)}
                            className={`p-3 border rounded-lg transition-all duration-300 flex flex-col items-center justify-center hover:bg-gray-700 ${
                              fontFamily === font.value ? 'border-blue-500 bg-gray-700/50' : 'border-gray-600'
                            }`}
                          >
                            <span className="text-2xl mb-1" style={{ fontFamily: font.value }}>
                              {font.sample}
                            </span>
                            <span className="text-xs text-gray-400">{font.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Button Style */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-3">
                        Button Style
                      </label>
                      <div className="flex space-x-3">
                        {buttonStyleOptions.map((style) => (
                          <button
                            key={style.name}
                            onClick={() => handleButtonStyleSelect(style)}
                            className={`flex-1 p-3 border transition-all duration-300 hover:bg-gray-700 ${
                              buttonStyle.value === style.value ? 'border-blue-500 bg-gray-700/50' : 'border-gray-600'
                            }`}
                            style={{ borderRadius: style.borderRadius }}
                          >
                            <div className="h-10 bg-blue-600 mb-2" style={{ borderRadius: style.borderRadius }}></div>
                            <span className="text-xs text-gray-300">{style.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Color Pickers */}
                    <div className="space-y-4 p-4 bg-gray-700/40 rounded-lg">
                      <h3 className="text-sm font-medium text-gray-300 mb-3">
                        Color Customization
                      </h3>
                      
                      {/* Background Color */}
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-gray-400">Background Color</label>
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-6 h-6 rounded border border-gray-600" 
                            style={{ backgroundColor: color }}
                          ></div>
                          <input
                            type="color"
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                            className="w-8 h-8 overflow-hidden cursor-pointer"
                          />
                        </div>
                      </div>
                      
                      {/* Text Color */}
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-gray-400">Text Color</label>
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-6 h-6 rounded border border-gray-600" 
                            style={{ backgroundColor: ptColor }}
                          ></div>
                          <input
                            type="color"
                            value={ptColor}
                            onChange={(e) => setPTColor(e.target.value)}
                            className="w-8 h-8 overflow-hidden cursor-pointer"
                          />
                        </div>
                      </div>
                      
                      {/* Button Color */}
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-gray-400">Button Color</label>
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-6 h-6 rounded border border-gray-600" 
                            style={{ backgroundColor: bColor }}
                          ></div>
                          <input
                            type="color"
                            value={bColor}
                            onChange={(e) => setBColor(e.target.value)}
                            className="w-8 h-8 overflow-hidden cursor-pointer"
                          />
                        </div>
                      </div>
                      
                      {/* Button Text Color */}
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-gray-400">Button Text Color</label>
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-6 h-6 rounded border border-gray-600" 
                            style={{ backgroundColor: btColor }}
                          ></div>
                          <input
                            type="color"
                            value={btColor}
                            onChange={(e) => setBTColor(e.target.value)}
                            className="w-8 h-8 overflow-hidden cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Links Tab */}
                {activeTab === 'links' && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <label className="flex items-center text-sm font-medium text-gray-300">
                        <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center mr-3">
                          <i className="fas fa-link text-white text-sm"></i>
                        </div>
                        Social Links
                      </label>
                      <button
                        onClick={addLink}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <i className="fas fa-plus mr-2"></i>
                        Add
                      </button>
                    </div>

                    {formErrors.links && (
                      <p className="mb-3 text-xs text-red-400">{formErrors.links}</p>
                    )}

                    <div className="space-y-4">
                      {links.map((link, index) => (
                        <div key={index} className="bg-gray-700 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-gray-300">Link {index + 1}</span>
                            {links.length > 1 && (
                              <button
                                onClick={() => removeLink(index)}
                                className="text-red-400 hover:text-red-300"
                              >
                                <i className="fas fa-trash text-sm"></i>
                              </button>
                            )}
                          </div>
                          
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs text-gray-400 mb-1">Icon</label>
                              <select
                                value={link.icon}
                                onChange={(e) => updateLink(index, 'icon', e.target.value)}
                                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                              >
                                {socialIconOptions.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            
                            <div>
                              <label className="block text-xs text-gray-400 mb-1">Link Text</label>
                              <input
                                type="text"
                                value={link.text}
                                onChange={(e) => updateLink(index, 'text', e.target.value)}
                                placeholder="e.g. Visit Website"
                                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-xs text-gray-400 mb-1">URL</label>
                              <input
                                type="url"
                                value={link.url}
                                onChange={(e) => updateLink(index, 'url', e.target.value)}
                                placeholder="https://example.com"
                                className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                              />
                              {formErrors[`linkUrl${index}`] && (
                                <p className="mt-1 text-xs text-red-400">{formErrors[`linkUrl${index}`]}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Create Button - Always visible */}
                <button
                  onClick={handleSave}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:-translate-y-1 shadow-lg"
                >
                  {isSaving ? (
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                  ) : (
                    <i className="fas fa-rocket mr-2"></i>
                  )}
                  {isSaving ? 'Saving...' : 'Create Landing Page'}
                </button>

                {/* Form Errors - Enhanced */}
                {Object.keys(formErrors).length > 0 && (
                  <div className="mt-4 p-4 bg-red-900/20 rounded-lg border border-red-500/20">
                    <p className="text-xs text-red-400 font-medium mb-2">
                      <i className="fas fa-exclamation-triangle mr-1"></i>
                      Please fix the following errors:
                    </p>
                    <ul className="list-disc list-inside text-red-300 text-xs">
                      {Object.entries(formErrors).map(([key, error]) => (
                        <li key={key}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel - Preview */}
            <div className="w-1/2 bg-gray-900 border-l border-gray-700">
              <div className="p-6 h-full">
                <div className="bg-gray-800 rounded-xl h-full flex flex-col">
                  {/* Preview Header */}
                  <div className="flex items-center justify-between p-4 border-b border-gray-700">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <i className="fas fa-eye text-white text-sm"></i>
                      </div>
                      <h2 className="text-lg font-semibold text-white">Live Preview</h2>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-gray-400">Mobile View</span>
                    </div>
                  </div>

                  {/* Template Info */}
                  <div className="px-4 py-2 bg-gray-700/50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">Template:</span>
                      <span className="text-sm text-blue-400 font-medium">
                        {template.name} ✨
                      </span>
                    </div>
                  </div>

                  {/* Preview Content */}
                  <div className="flex-1 p-6 flex items-center justify-center">
                    <div className="w-80 h-[600px] bg-gray-800 rounded-2xl border border-gray-600 overflow-hidden shadow-2xl">
                      {/* Mobile Frame */}
                      <div className="bg-black rounded-2xl p-1 h-full">
                        <div className="rounded-xl overflow-hidden h-full" style={{ backgroundColor: color }}>
                          <div 
                            className="px-6 py-8 text-center h-full flex flex-col justify-center" 
                            style={{ 
                              color: ptColor,
                              fontFamily: fontFamily
                            }}
                          >
                            {/* Logo */}
                            {getDisplayLogo() && (
                              <img 
                                src={getDisplayLogo()} 
                                alt="Business Logo" 
                                className="w-16 h-16 mx-auto mb-4 rounded-full object-cover shadow-lg"
                              />
                            )}
                            
                            {/* Business Name */}
                            <h1 className="text-xl font-bold mb-3">
                              {getDisplayBusinessName()}
                            </h1>
                            
                            {/* Intro */}
                            <p className="text-sm mb-6 opacity-90 leading-relaxed">
                              {getDisplayIntro()}
                            </p>
                            
                            {/* Links */}
                            <div className="space-y-3">
                              {getDisplayLinks().map((link, index) => (
                                <a
                                  key={index}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-md text-sm"
                                  style={{ 
                                    backgroundColor: bColor, 
                                    color: btColor,
                                    borderRadius: buttonStyle.borderRadius
                                  }}
                                >
                                  <i className={`${link.icon} text-sm`}></i>
                                  <span className="font-medium">{link.text}</span>
                                </a>
                              ))}
                            </div>

                            {/* Sample data indicator */}
                            {(!businessName.trim() || !intro.trim() || getDisplayLinks() === sampleData.links) && (
                              <div className="mt-6 p-2 bg-blue-900/20 rounded-lg border border-blue-500/20">
                                <p className="text-xs text-blue-400">
                                  <i className="fas fa-info-circle mr-1"></i>
                                  Showing sample data. Start typing to see your content!
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pro Modal */}
          {isProModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 backdrop-blur-sm">
              <div className="bg-gray-800 rounded-lg shadow-2xl max-w-md w-full m-4 p-6 border border-gray-700">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                    <i className="fas fa-crown text-2xl text-white"></i>
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-2">Premium Template</h3>
                  <p className="text-gray-400 mb-6">
                    This is a premium template. For this demo, you can use it for free!
                  </p>
                  
                  <div className="flex space-x-3">
                    <button
                      onClick={handleClosePro}
                      className="flex-1 px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleGetPro}
                      className="flex-1 px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg hover:from-yellow-600 hover:to-orange-600 transition-colors"
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Full Preview Modal */}
          {showFullPreview && <FullPreviewModal />}
        </div>
      )}
    </>
  );
}

export default App;