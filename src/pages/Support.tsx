import React, { useState } from 'react';
import { MessageSquare, Phone, Mail, HelpCircle, Search, ChevronDown, ChevronUp, Send, BookOpen, Tag, Clock } from 'lucide-react';

interface FAQ {
  question: string;
  answer: string;
  category: string;
}

interface KnowledgeArticle {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: number;
}

const faqs: FAQ[] = [
  {
    question: "How do I schedule an appointment?",
    answer: "You can schedule an appointment through our healthcare portal. Simply log in, navigate to the appointments section, and select your preferred healthcare provider and time slot.",
    category: "Appointments"
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept all major credit cards, debit cards, and digital payment methods. Payment is processed securely through our platform.",
    category: "Billing"
  },
  {
    question: "How can I view my medical records?",
    answer: "Your medical records are available in your patient portal. Log in to your account and navigate to the 'Medical Records' section to view your complete history.",
    category: "Medical Records"
  },
  {
    question: "What should I do in case of a medical emergency?",
    answer: "In case of a medical emergency, please dial your local emergency number immediately. For non-emergency situations, you can use our 24/7 chat support.",
    category: "Emergency"
  },
  {
    question: "How do I update my personal information?",
    answer: "You can update your personal information in the Account Settings section. Make sure to keep your contact details and medical history up to date.",
    category: "Account"
  },
  {
    question: "Is my medical data secure?",
    answer: "Yes, we implement industry-standard security measures and comply with all relevant healthcare data protection regulations to ensure your medical information is secure.",
    category: "Privacy"
  }
];

const knowledgeBase: KnowledgeArticle[] = [
  {
    id: '1',
    title: 'Understanding Your Medical Records',
    excerpt: 'A comprehensive guide to accessing, interpreting, and managing your medical records in our system.',
    category: 'Medical Records',
    readTime: 5
  },
  {
    id: '2',
    title: 'Insurance Coverage Guide',
    excerpt: 'Learn about insurance coverage, claims processing, and how to maximize your benefits.',
    category: 'Insurance',
    readTime: 8
  },
  {
    id: '3',
    title: 'Telehealth Services Overview',
    excerpt: 'Everything you need to know about our telehealth services and how to prepare for virtual consultations.',
    category: 'Services',
    readTime: 6
  },
  {
    id: '4',
    title: 'Privacy and Security Measures',
    excerpt: 'Detailed information about how we protect your medical data and ensure your privacy.',
    category: 'Privacy',
    readTime: 7
  }
];

const categories = ['All', 'Medical Records', 'Insurance', 'Services', 'Privacy', 'Billing', 'Appointments'];

const SupportPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [ticketPriority, setTicketPriority] = useState('normal');
  const [ticketType, setTicketType] = useState('general');

  const filteredFAQs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredArticles = knowledgeBase.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         article.excerpt.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || article.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Here you would typically send the ticket to your backend
      console.log('Ticket submitted:', {
        subject: ticketSubject,
        message: ticketMessage,
        priority: ticketPriority,
        type: ticketType
      });
      
      // Clear form
      setTicketSubject('');
      setTicketMessage('');
      setTicketPriority('normal');
      setTicketType('general');
      
      // Show success message (you might want to add a toast notification here)
      alert('Support ticket submitted successfully!');
    } catch (error) {
      console.error('Error submitting ticket:', error);
      alert('Failed to submit ticket. Please try again.');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-12">
        <h1 className="text-3xl font-bold text-gray-900">Support Center</h1>
        <p className="mt-2 text-gray-600">Get help with your healthcare needs</p>
      </div>

      {/* Quick Contact Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <MessageSquare className="h-6 w-6 text-green-600" />
            <h3 className="ml-2 text-lg font-semibold">Live Chat</h3>
          </div>
          <p className="text-gray-600 mb-4">Chat with our support team 24/7</p>
          <button className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
            Start Chat
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <Phone className="h-6 w-6 text-green-600" />
            <h3 className="ml-2 text-lg font-semibold">Phone Support</h3>
          </div>
          <p className="text-gray-600 mb-4">Call us at 1-800-HEALTH</p>
          <button className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
            Call Now
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <Mail className="h-6 w-6 text-green-600" />
            <h3 className="ml-2 text-lg font-semibold">Email Support</h3>
          </div>
          <p className="text-gray-600 mb-4">Get help via email</p>
          <button className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
            Send Email
          </button>
        </div>
      </div>

      {/* Knowledge Base Section */}
      <div className="bg-white rounded-lg shadow mb-12">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center mb-6">
            <BookOpen className="h-6 w-6 text-green-600" />
            <h2 className="ml-2 text-xl font-semibold">Knowledge Base</h2>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-sm ${
                  selectedCategory === category
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Search knowledge base..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredArticles.map((article) => (
              <div key={article.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <h3 className="text-lg font-medium text-gray-900 mb-2">{article.title}</h3>
                <p className="text-gray-600 text-sm mb-4">{article.excerpt}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm text-gray-500">
                    <Tag className="h-4 w-4 mr-1" />
                    {article.category}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="h-4 w-4 mr-1" />
                    {article.readTime} min read
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-white rounded-lg shadow mb-12">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <HelpCircle className="h-6 w-6 text-green-600" />
              <h2 className="ml-2 text-xl font-semibold">Frequently Asked Questions</h2>
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Search FAQs..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {filteredFAQs.map((faq, index) => (
              <div key={index} className="border-b border-gray-200 last:border-0 pb-4 last:pb-0">
                <button
                  className="w-full flex items-center justify-between text-left"
                  onClick={() => setExpandedFAQ(expandedFAQ === index ? null : index)}
                >
                  <span className="text-gray-900 font-medium">{faq.question}</span>
                  {expandedFAQ === index ? (
                    <ChevronUp className="h-5 w-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-gray-500" />
                  )}
                </button>
                {expandedFAQ === index && (
                  <p className="mt-2 text-gray-600">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Support Ticket Form */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Submit a Support Ticket</h2>
          <p className="mt-1 text-gray-600">Can't find what you're looking for? Submit a ticket and we'll help you out.</p>
        </div>
        <div className="p-6">
          <form onSubmit={handleTicketSubmit} className="space-y-6">
            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700">
                Subject
              </label>
              <input
                type="text"
                id="subject"
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="type" className="block text-sm font-medium text-gray-700">
                  Ticket Type
                </label>
                <select
                  id="type"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                  value={ticketType}
                  onChange={(e) => setTicketType(e.target.value)}
                >
                  <option value="general">General Inquiry</option>
                  <option value="technical">Technical Issue</option>
                  <option value="billing">Billing Question</option>
                  <option value="appointment">Appointment Related</option>
                </select>
              </div>

              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700">
                  Priority
                </label>
                <select
                  id="priority"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value)}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-700">
                Message
              </label>
              <textarea
                id="message"
                rows={4}
                required
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
              ></textarea>
            </div>

            <div>
              <button
                type="submit"
                className="flex items-center justify-center w-full px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                <Send className="h-4 w-4 mr-2" />
                Submit Ticket
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;