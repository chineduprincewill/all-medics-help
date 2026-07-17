import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, HeadsetIcon, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import { useAuthStore } from '../store/authStore';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

const slides = [
  {
    image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?ixlib=rb-1.2.1&auto=format&fit=crop&w=2850&q=80",
    title: "Your Health, Our Priority",
    description: "Access quality healthcare products and services from trusted providers."
  },
  {
    image: "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?ixlib=rb-1.2.1&auto=format&fit=crop&w=2850&q=80",
    title: "24/7 Support",
    description: "Get instant help whenever you need it."
  },
  {
    image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-1.2.1&auto=format&fit=crop&w=2850&q=80",
    title: "Premium Healthcare",
    description: "Shop high-quality healthcare and manage your health records - all in one place."
  }
];

const features = [
  {
    icon: ShoppingBag,
    title: "Marketplace",
    description: "Browse and purchase from our wide selection of healthcare products",
    path: "/marketplace",
    color: "bg-blue-500"
  },
  {
    icon: Heart,
    title: "Healthcare Services",
    description: "Connect with healthcare professionals and access medical services",
    path: "/healthcare",
    color: "bg-green-500"
  },
  {
    icon: HeadsetIcon,
    title: "24/7 Support",
    description: "Get help anytime with our dedicated support team",
    path: "/support",
    color: "bg-purple-500"
  }
];

const Home = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const handleFeatureClick = (path: string) => {
    if (!user) {
      navigate('/login', { state: { returnTo: path } });
    } else {
      navigate(path);
    }
  };

  return (
    <div className="space-y-16">
      {/* Hero Section with Slider */}
      <section className="relative h-[600px]">
        <Swiper
          modules={[Autoplay, Pagination, Navigation]}
          autoplay={{ delay: 5000 }}
          pagination={{ clickable: true }}
          navigation
          loop
          className="h-full"
        >
          {slides.map((slide, index) => (
            <SwiperSlide key={index}>
              <div className="relative h-full">
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
                    <h1 className="text-4xl md:text-6xl font-bold mb-4">
                      {slide.title}
                    </h1>
                    <p className="text-xl md:text-2xl mb-8">
                      {slide.description}
                    </p>
                    <Link
                      to={user ? "/marketplace" : "/register"}
                      className="inline-block bg-green-500 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-green-600 transition-colors"
                    >
                      {user ? 'Explore Marketplace' : 'Get Started'}
                    </Link>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Our Services
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            Everything you need for your healthcare journey
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <button
              key={index}
              onClick={() => handleFeatureClick(feature.path)}
              className="group bg-white rounded-2xl shadow-lg overflow-hidden transform transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
            >
              <div className="p-8">
                <div className={`${feature.color} inline-block p-3 rounded-lg text-white mb-6`}>
                  <feature.icon className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-4 group-hover:text-green-600">
                  {feature.title}
                </h3>
                <p className="text-gray-600 mb-6">
                  {feature.description}
                </p>
                <div className="flex items-center text-green-600 group-hover:text-green-700">
                  <span className="font-medium">Learn more</span>
                  <ChevronRight className="ml-2 h-5 w-5 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Statistics Section */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-green-600 mb-2">10k+</div>
              <div className="text-gray-600">Active Users</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-green-600 mb-2">500+</div>
              <div className="text-gray-600">Healthcare Providers</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-green-600 mb-2">24/7</div>
              <div className="text-gray-600">Support Available</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-green-600 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-green-100 mb-8">
            Join thousands of users who trust our platform for their healthcare needs
          </p>
          <Link
            to={user ? '/marketplace' : '/register'}
            className="inline-block bg-white text-green-600 px-8 py-3 rounded-lg text-lg font-medium hover:bg-green-50 transition-colors"
          >
            {user ? 'Browse Marketplace' : 'Create Account'}
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;