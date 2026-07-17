import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Star, ThumbsUp, ThumbsDown, Calendar, User, MessageSquare,
  Plus, Search, CheckCircle, Building2
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Review {
  id: string;
  reviewer_id: string;
  provider_id: string;
  rating: number;
  review_text: string;
  visit_date: string | null;
  would_recommend: boolean;
  created_at: string;
  is_verified: boolean;
  reviewer_name?: string;
  provider_name?: string;
}

interface Provider {
  id: string;
  first_name: string;
  last_name: string | null;
  full_name: string | null;
  entity_type: string | null;
  specialization_name: string | null;
  role: string;
  avg_rating: number;
  total_reviews: number;
}

function getProviderDisplayName(provider: Pick<Provider, 'first_name' | 'last_name' | 'full_name' | 'entity_type'>): string {
  if (provider.entity_type === 'institution') {
    return provider.full_name || provider.first_name || 'Unknown Institution';
  }
  return provider.full_name || [provider.first_name, provider.last_name].filter(Boolean).join(' ') || 'Unknown Provider';
}

export default function ProviderReviewSystem() {
  const [view, setView] = useState<'browse' | 'write'>('browse');
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [reviewForm, setReviewForm] = useState({
    provider_id: '',
    rating: 5,
    review_text: '',
    visit_date: '',
    would_recommend: true
  });

  useEffect(() => {
    loadProviders();
  }, []);

  useEffect(() => {
    if (selectedProvider) {
      loadProviderReviews(selectedProvider.id);
    }
  }, [selectedProvider]);

  const loadProviders = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, full_name, entity_type, role, specializations(name)')
        .eq('role', 'healthcare')
        .order('full_name');

      if (error) throw error;

      const providersWithRatings = await Promise.all(
        (data || []).map(async (provider) => {
          const { data: ratingData } = await supabase
            .rpc('get_provider_rating', { provider_uuid: provider.id });

          return {
            ...provider,
            specialization_name: (provider.specializations as any)?.name ?? null,
            avg_rating: ratingData?.average_rating || 0,
            total_reviews: ratingData?.total_reviews || 0
          };
        })
      );

      setProviders(providersWithRatings);
    } catch (error: any) {
      toast.error('Failed to load providers');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadProviderReviews = async (providerId: string) => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('provider_reviews')
        .select(`
          *,
          reviewer:reviewer_id(first_name, last_name, full_name),
          provider:provider_id(first_name, last_name, full_name, entity_type)
        `)
        .eq('provider_id', providerId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedReviews = (data || []).map(review => ({
        ...review,
        reviewer_name: review.reviewer?.full_name
          ? review.reviewer.full_name.split(' ')[0] + (review.reviewer.full_name.split(' ')[1] ? ' ' + review.reviewer.full_name.split(' ')[1][0] + '.' : '')
          : `${review.reviewer?.first_name || 'Anonymous'} ${(review.reviewer?.last_name || '')[0] ? (review.reviewer?.last_name || '')[0] + '.' : ''}`.trim(),
        provider_name: getProviderDisplayName(review.provider || { first_name: '', last_name: null, full_name: null, entity_type: null })
      }));

      setReviews(formattedReviews);
    } catch (error: any) {
      toast.error('Failed to load reviews');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reviewForm.provider_id) {
      toast.error('Please select a provider');
      return;
    }

    if (!reviewForm.review_text.trim()) {
      toast.error('Please write a review');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please log in to submit a review');
        return;
      }

      const { error } = await supabase
        .from('provider_reviews')
        .insert({
          reviewer_id: user.id,
          provider_id: reviewForm.provider_id,
          rating: reviewForm.rating,
          review_text: reviewForm.review_text,
          visit_date: reviewForm.visit_date || null,
          would_recommend: reviewForm.would_recommend
        });

      if (error) throw error;

      toast.success('Review submitted successfully');
      setReviewForm({
        provider_id: '',
        rating: 5,
        review_text: '',
        visit_date: '',
        would_recommend: true
      });
      setView('browse');
      loadProviders();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit review');
      console.error(error);
    }
  };

  const renderStars = (rating: number, size: 'small' | 'large' = 'small') => {
    const sizeClass = size === 'large' ? 'w-6 h-6' : 'w-4 h-4';
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${sizeClass} ${
              star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const filteredProviders = providers.filter(provider =>
    getProviderDisplayName(provider).toLowerCase().includes(searchTerm.toLowerCase()) ||
    (provider.specialization_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (view === 'write') {
    return (
      <div>
        <button
          onClick={() => setView('browse')}
          className="text-blue-600 hover:text-blue-700 mb-6"
        >
          ← Back to Reviews
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Write a Review</h2>

          <form onSubmit={handleSubmitReview} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Provider *
              </label>
              <select
                value={reviewForm.provider_id}
                onChange={(e) => setReviewForm({ ...reviewForm, provider_id: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Choose a healthcare provider...</option>
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {getProviderDisplayName(provider)}{provider.specialization_name ? ` — ${provider.specialization_name}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rating *
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`w-8 h-8 cursor-pointer transition-colors ${
                        star <= reviewForm.rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300 hover:text-yellow-200'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-gray-600">({reviewForm.rating} star{reviewForm.rating !== 1 ? 's' : ''})</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Visit Date (Optional)
              </label>
              <input
                type="date"
                value={reviewForm.visit_date}
                onChange={(e) => setReviewForm({ ...reviewForm, visit_date: e.target.value })}
                max={new Date().toISOString().split('T')[0]}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Review *
              </label>
              <textarea
                value={reviewForm.review_text}
                onChange={(e) => setReviewForm({ ...reviewForm, review_text: e.target.value })}
                rows={6}
                placeholder="Share your experience with this provider..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="would_recommend"
                checked={reviewForm.would_recommend}
                onChange={(e) => setReviewForm({ ...reviewForm, would_recommend: e.target.checked })}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="would_recommend" className="text-sm text-gray-700">
                I would recommend this provider to others
              </label>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold"
              >
                Submit Review
              </button>
              <button
                type="button"
                onClick={() => setView('browse')}
                className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Provider Reviews</h1>
            <p className="text-gray-600">Read and write reviews for healthcare providers</p>
          </div>
          <button
            onClick={() => setView('write')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5" />
            Write Review
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search providers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {loading && !selectedProvider ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-4">
              <h2 className="font-semibold text-gray-900 mb-4">Healthcare Providers</h2>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {filteredProviders.length === 0 ? (
                  <p className="text-gray-500 text-sm">No providers found</p>
                ) : (
                  filteredProviders.map((provider) => (
                    <button
                      key={provider.id}
                      onClick={() => setSelectedProvider(provider)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedProvider?.id === provider.id
                          ? 'bg-blue-50 border-2 border-blue-500'
                          : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            {provider.entity_type === 'institution'
                              ? <Building2 className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                              : <User className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />}
                            <p className="font-semibold text-gray-900 text-sm leading-tight">
                              {getProviderDisplayName(provider)}
                            </p>
                          </div>
                          {provider.specialization_name && (
                            <p className="text-xs text-gray-500 ml-5 mb-0.5">{provider.specialization_name}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            {renderStars(Math.round(provider.avg_rating))}
                            <span className="text-xs text-gray-600">
                              ({provider.total_reviews} {provider.total_reviews === 1 ? 'review' : 'reviews'})
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {selectedProvider ? (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-start gap-2 mb-2">
                    {selectedProvider.entity_type === 'institution'
                      ? <Building2 className="w-6 h-6 text-gray-500 flex-shrink-0 mt-1" />
                      : <User className="w-6 h-6 text-gray-500 flex-shrink-0 mt-1" />}
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        {getProviderDisplayName(selectedProvider)}
                      </h2>
                      {selectedProvider.specialization_name && (
                        <p className="text-sm text-gray-500 mt-0.5">{selectedProvider.specialization_name}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mb-4">
                    {renderStars(Math.round(selectedProvider.avg_rating), 'large')}
                    <span className="text-2xl font-bold text-gray-900">
                      {selectedProvider.avg_rating.toFixed(1)}
                    </span>
                    <span className="text-gray-600">
                      ({selectedProvider.total_reviews} {selectedProvider.total_reviews === 1 ? 'review' : 'reviews'})
                    </span>
                  </div>
                </div>

                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="bg-white rounded-lg shadow-md p-8 text-center">
                    <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No reviews yet for this provider</p>
                    <button
                      onClick={() => {
                        setReviewForm({ ...reviewForm, provider_id: selectedProvider.id });
                        setView('write');
                      }}
                      className="mt-4 text-blue-600 hover:text-blue-700 font-semibold"
                    >
                      Be the first to review
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                              <User className="w-6 h-6 text-gray-600" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{review.reviewer_name}</p>
                              <div className="flex items-center gap-2">
                                {renderStars(review.rating)}
                                {review.is_verified && (
                                  <CheckCircle className="w-4 h-4 text-blue-600" title="Verified review" />
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            {review.visit_date && (
                              <p className="text-sm text-gray-600 flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {format(new Date(review.visit_date), 'MMM d, yyyy')}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                              Posted {format(new Date(review.created_at), 'MMM d, yyyy')}
                            </p>
                          </div>
                        </div>

                        <p className="text-gray-700 mb-3">{review.review_text}</p>

                        <div className="flex items-center gap-2">
                          {review.would_recommend ? (
                            <div className="flex items-center gap-1 text-green-600 text-sm">
                              <ThumbsUp className="w-4 h-4" />
                              <span>Would recommend</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-red-600 text-sm">
                              <ThumbsDown className="w-4 h-4" />
                              <span>Would not recommend</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Select a provider to view their reviews</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
