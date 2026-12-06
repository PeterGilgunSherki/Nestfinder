import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { useAuthContext } from '../context/AuthContext';
import {
    fetchListings,
    createListing,
    updateListing,
    deleteListing
} from '../redux/listingsSlice';
import { useNavigate } from 'react-router-dom';
import './homepage.css';

const API_BASE =
    import.meta.env.VITE_API_URL || 'https://nestfinder-sxcw.onrender.com/api';

const INITIAL_FORM = {
    title: '',
    location: '',
    spaceType: 'Spare Room',
    price: 0,
    beds: 1,
    baths: 1,
    maxDuration: 14,
    rules: 'Quiet hours after 10 PM, pet friendly'
};

const Dashboard = () => {
    const { user, userToken, logoutUser } = useAuthContext();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { items: allListings, status: listingsStatus } = useSelector((state) => state.listings);

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [editingId, setEditingId] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [requests, setRequests] = useState([]);
    const [requestsLoading, setRequestsLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const userId = user?.id || user?._id;

    useEffect(() => {
        if (listingsStatus === 'idle') {
            dispatch(fetchListings());
        }
    }, [listingsStatus, dispatch]);

    useEffect(() => {
        const loadHostRequests = async () => {
            if (user?.role === 'host' && userId && userToken) {
                setRequestsLoading(true);
                try {
                    const res = await axios.get(`${API_BASE}/requests/host/${userId}`, {
                        headers: { Authorization: `Bearer ${userToken}` }
                    });
                    setRequests(res.data);
                } catch (err) {
                    setMessage(err.response?.data?.message || 'Failed to fetch incoming requests');
                } finally {
                    setRequestsLoading(false);
                }
            }
        };
        loadHostRequests();
    }, [user?.role, userId, userToken]);

    const displayedListings = useMemo(() => {
        if (user?.role === 'host' && userId) {
            return allListings.filter(
                (item) => item.user === userId || item.user?._id === userId
            );
        }
        return allListings;
    }, [allListings, user?.role, userId]);

    const validateForm = () => {
        const errors = {};
        if (!formData.title.trim() || formData.title.trim().length < 3) {
            errors.title = 'Title must be at least 3 characters long.';
        }
        if (!formData.location.trim() || formData.location.trim().length < 2) {
            errors.location = 'City or neighborhood is required (min 2 characters).';
        }
        if (Number(formData.price) < 0 || Number.isNaN(Number(formData.price))) {
            errors.price = 'Price must be 0 or higher.';
        }
        if (!Number.isInteger(Number(formData.beds)) || Number(formData.beds) < 1) {
            errors.beds = 'At least 1 bed is required.';
        }
        if (Number(formData.baths) < 0.5 || Number.isNaN(Number(formData.baths))) {
            errors.baths = 'At least 0.5 baths is required.';
        }
        if (
            !Number.isInteger(Number(formData.maxDuration)) ||
            Number(formData.maxDuration) < 1 ||
            Number(formData.maxDuration) > 365
        ) {
            errors.maxDuration = 'Max stay must be between 1 and 365 days.';
        }
        if (formData.rules.length > 500) {
            errors.rules = 'House rules cannot exceed 500 characters.';
        }
        return errors;
    };

    const resetForm = () => {
        setFormData(INITIAL_FORM);
        setEditingId(null);
        setImageFile(null);
        setImagePreview('');
        setFieldErrors({});
    };

    const handleStartEdit = (listing) => {
        setEditingId(listing._id);
        setConfirmDeleteId(null);
        setMessage('');
        setFieldErrors({});
        setImageFile(null);
        setImagePreview(listing.image || '');
        setFormData({
            title: listing.title || '',
            location: listing.location || '',
            spaceType: listing.spaceType || 'Spare Room',
            price: listing.price ?? 0,
            beds: listing.beds ?? 1,
            baths: listing.baths ?? 1,
            maxDuration: listing.maxDuration ?? 14,
            rules: listing.rules || ''
        });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setMessage('');

        const errors = validateForm();
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return;
        }
        setFieldErrors({});
        setLoading(true);

        try {
            const payload = new FormData();
            payload.append('title', formData.title.trim());
            payload.append('location', formData.location.trim());
            payload.append('spaceType', formData.spaceType);
            payload.append('price', Number(formData.price));
            payload.append('beds', Number(formData.beds));
            payload.append('baths', Number(formData.baths));
            payload.append('maxDuration', Number(formData.maxDuration));
            payload.append('rules', formData.rules.trim());
            if (imageFile) {
                payload.append('image', imageFile);
            }

            if (editingId) {
                await dispatch(
                    updateListing({ id: editingId, formData: payload, token: userToken })
                ).unwrap();
                setMessage('Space updated successfully!');
            } else {
                await dispatch(createListing({ formData: payload, token: userToken })).unwrap();
                setMessage('Space posted successfully!');
            }

            resetForm();
        } catch (err) {
            setMessage(typeof err === 'string' ? err : 'Failed to save space');
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmDelete = async (id) => {
        try {
            await dispatch(deleteListing({ id, token: userToken })).unwrap();
            setConfirmDeleteId(null);
            if (editingId === id) {
                resetForm();
            }
            setMessage('Space removed successfully!');
        } catch {
            setMessage('Failed to delete listing');
        }
    };

    const handleRequestStatus = async (requestId, nextStatus) => {
        try {
            const res = await axios.patch(
                `${API_BASE}/requests/${requestId}/status`,
                { status: nextStatus },
                { headers: { Authorization: `Bearer ${userToken}` } }
            );
            setRequests((prev) =>
                prev.map((reqItem) =>
                    reqItem._id === requestId ? { ...reqItem, status: res.data.status } : reqItem
                )
            );
            setMessage(`Request marked as ${nextStatus} successfully!`);
        } catch (err) {
            setMessage(err.response?.data?.message || 'Failed to update request status');
        }
    };

    const handleRequestSupport = async (listing) => {
        try {
            await axios.post(
                `${API_BASE}/requests`,
                {
                    listingId: listing._id,
                    message: 'Hello, I am requesting support for this safe space.'
                },
                { headers: { Authorization: `Bearer ${userToken}` } }
            );
            setMessage(`Support request sent successfully to the host for "${listing.title}"!`);
        } catch (err) {
            setMessage(err.response?.data?.message || 'Failed to send support request');
        }
    };

    const handleImageUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            setFieldErrors((prev) => ({
                ...prev,
                image: 'Only PNG, JPG, or WEBP images are allowed.'
            }));
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setFieldErrors((prev) => ({
                ...prev,
                image: 'File size is too large. Please select an image under 2MB.'
            }));
            return;
        }

        setFieldErrors((prev) => ({ ...prev, image: '' }));
        setImageFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setImagePreview(reader.result);
        reader.readAsDataURL(file);
    };

    const quickExit = () => {
        window.location.href = 'https://www.google.com';
    };

    const errorTextStyle = {
        color: '#dc2626',
        fontSize: '0.78rem',
        marginTop: '0.25rem',
        display: 'block'
    };

    return (
        <div style={{ maxWidth: '1100px', margin: '2rem auto', padding: '0 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
                <div>
                    <h1 style={{ fontSize: '1.75rem', color: '#0f172a', margin: 0 }}>
                        {user?.role === 'host' ? 'Host Community Portal' : 'Seeker Support Portal'}
                    </h1>
                    <p style={{ color: '#64748b', margin: '0.25rem 0 0 0', fontSize: '0.95rem' }}>
                        Logged in as <strong>{user?.email}</strong> ({user?.role?.toUpperCase() || 'MEMBER'})
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {user?.role === 'seeker' && (
                        <button
                            type="button"
                            onClick={quickExit}
                            style={{ backgroundColor: '#dc2626', color: '#fff', border: 'none', padding: '0.6rem 1rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                            Quick Exit
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            logoutUser();
                            navigate('/');
                        }}
                        style={{ backgroundColor: 'transparent', border: '1px solid #cbd5e1', padding: '0.6rem 1rem', borderRadius: '6px', cursor: 'pointer' }}
                    >
                        Sign Out
                    </button>
                </div>
            </div>

            {message && (
                <p
                    style={{
                        marginTop: '1rem',
                        padding: '0.65rem 0.9rem',
                        borderRadius: '6px',
                        backgroundColor: message.includes('success') ? '#dcfce7' : '#fee2e2',
                        color: message.includes('success') ? '#166534' : '#991b1b',
                        fontSize: '0.9rem'
                    }}
                >
                    {message}
                </p>
            )}

            {user?.role === 'host' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
                    <div style={{ backgroundColor: '#ffffff', padding: '1.75rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h2 style={{ fontSize: '1.25rem', margin: 0, color: '#0f172a' }}>
                                {editingId ? 'Edit Offered Space' : 'Offer a Safe Space'}
                            </h2>
                            {editingId && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    style={{ backgroundColor: '#f1f5f9', border: 'none', padding: '0.35rem 0.7rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleFormSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Listing Title</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Peaceful Private Bedroom"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.title ? '#dc2626' : '#cbd5e1'}` }}
                                />
                                {fieldErrors.title && <span style={errorTextStyle}>{fieldErrors.title}</span>}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>City / Neighborhood</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Tel Aviv"
                                        value={formData.location}
                                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.location ? '#dc2626' : '#cbd5e1'}` }}
                                    />
                                    {fieldErrors.location && <span style={errorTextStyle}>{fieldErrors.location}</span>}
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Space Type</label>
                                    <select
                                        value={formData.spaceType}
                                        onChange={(e) => setFormData({ ...formData, spaceType: e.target.value })}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                    >
                                        <option value="Spare Room">Spare Room</option>
                                        <option value="Living Room Couch">Living Room Couch</option>
                                        <option value="In-law Suite">In-law Suite</option>
                                        <option value="Entire Apartment">Entire Apartment</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Price ($/mo)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.price}
                                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.price ? '#dc2626' : '#cbd5e1'}` }}
                                    />
                                    {fieldErrors.price && <span style={errorTextStyle}>{fieldErrors.price}</span>}
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Max Days</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.maxDuration}
                                        onChange={(e) => setFormData({ ...formData, maxDuration: e.target.value })}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.maxDuration ? '#dc2626' : '#cbd5e1'}` }}
                                    />
                                    {fieldErrors.maxDuration && <span style={errorTextStyle}>{fieldErrors.maxDuration}</span>}
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Beds</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.beds}
                                        onChange={(e) => setFormData({ ...formData, beds: e.target.value })}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.beds ? '#dc2626' : '#cbd5e1'}` }}
                                    />
                                    {fieldErrors.beds && <span style={errorTextStyle}>{fieldErrors.beds}</span>}
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Baths</label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        min="0.5"
                                        value={formData.baths}
                                        onChange={(e) => setFormData({ ...formData, baths: e.target.value })}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.baths ? '#dc2626' : '#cbd5e1'}` }}
                                    />
                                    {fieldErrors.baths && <span style={errorTextStyle}>{fieldErrors.baths}</span>}
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>House Rules & Boundaries</label>
                                <textarea
                                    rows="3"
                                    value={formData.rules}
                                    onChange={(e) => setFormData({ ...formData, rules: e.target.value })}
                                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: `1px solid ${fieldErrors.rules ? '#dc2626' : '#cbd5e1'}` }}
                                />
                                {fieldErrors.rules && <span style={errorTextStyle}>{fieldErrors.rules}</span>}
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem' }}>Upload Space Photo</label>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleImageUpload}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#fff' }}
                                />
                                {fieldErrors.image && <span style={errorTextStyle}>{fieldErrors.image}</span>}
                                {imagePreview && (
                                    <div style={{ marginTop: '0.5rem' }}>
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '6px' }}
                                        />
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                style={{ padding: '0.75rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                            >
                                {loading
                                    ? editingId
                                        ? 'Saving Changes...'
                                        : 'Publishing...'
                                    : editingId
                                    ? 'Save Changes'
                                    : 'Publish Space Offer'}
                            </button>
                        </form>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <div style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: '#0f172a' }}>Incoming Requests ({requests.length})</h2>
                            {requestsLoading ? (
                                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Loading incoming requests...</p>
                            ) : requests.length === 0 ? (
                                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No seekers have contacted you yet.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {requests.map((reqItem) => (
                                        <div
                                            key={reqItem._id}
                                            style={{ border: '1px solid #cbd5e1', padding: '1rem', borderRadius: '8px', backgroundColor: '#f8fafc' }}
                                        >
                                            <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600', color: '#1e293b' }}>
                                                {reqItem.listing?.title || 'Safe Space'} ({reqItem.listing?.location})
                                            </p>
                                            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: '#475569' }}>
                                                Seeker Contact: <strong>{reqItem.seeker?.email}</strong> — Status: <strong>{reqItem.status}</strong>
                                            </p>
                                            <p style={{ margin: '0 0 0.75rem 0', fontStyle: 'italic', color: '#64748b', fontSize: '0.85rem' }}>
                                                "{reqItem.message}"
                                            </p>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRequestStatus(reqItem._id, 'accepted')}
                                                    style={{ padding: '0.4rem 0.75rem', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRequestStatus(reqItem._id, 'declined')}
                                                    style={{ padding: '0.4rem 0.75rem', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
                                                >
                                                    Decline
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: '#0f172a' }}>Your Offered Spaces</h2>
                            {listingsStatus === 'loading' ? (
                                <p style={{ color: '#64748b' }}>Loading spaces...</p>
                            ) : displayedListings.length === 0 ? (
                                <p style={{ color: '#64748b' }}>You haven't posted any spaces yet.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {displayedListings.map((item) => (
                                        <div
                                            key={item._id}
                                            style={{ backgroundColor: '#ffffff', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                                        >
                                            <div>
                                                <h3 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>{item.title}</h3>
                                                <p style={{ margin: '0.25rem 0', color: '#64748b', fontSize: '0.85rem' }}>
                                                    {item.location} • {item.price === 0 ? 'Free' : `$${item.price}/mo`}
                                                </p>
                                                <span style={{ fontSize: '0.75rem', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                                                    Max Stay: {item.maxDuration || item.sqft || 14} days
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleStartEdit(item)}
                                                    style={{ backgroundColor: '#e0f2fe', color: '#0369a1', border: 'none', padding: '0.5rem 0.75rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}
                                                >
                                                    Edit
                                                </button>
                                                {confirmDeleteId === item._id ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleConfirmDelete(item._id)}
                                                            style={{ backgroundColor: '#dc2626', color: '#fff', border: 'none', padding: '0.5rem 0.75rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
                                                        >
                                                            Confirm
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmDeleteId(null)}
                                                            style={{ backgroundColor: '#e2e8f0', color: '#334155', border: 'none', padding: '0.5rem 0.65rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmDeleteId(item._id)}
                                                        style={{ backgroundColor: '#fee2e2', color: '#ef4444', border: 'none', padding: '0.5rem 0.75rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ marginTop: '2rem' }}>
                    <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem' }}>
                        <h2 style={{ color: '#0369a1', marginTop: 0, fontSize: '1.25rem' }}>Safety & Privacy Checklist</h2>
                        <ul style={{ color: '#0c4a6e', paddingLeft: '1.25rem', margin: '0.5rem 0 0 0', lineHeight: '1.6' }}>
                            <li>Never share your exact current location until you feel comfortable with a verified host.</li>
                            <li>Use our internal messaging to communicate before meeting.</li>
                            <li>Use the red <strong>Quick Exit</strong> button at the top right to immediately leave this site if needed.</li>
                        </ul>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2 style={{ fontSize: '1.25rem', color: '#0f172a', margin: 0 }}>Explore Safe Spaces Nearby</h2>
                        <button
                            type="button"
                            onClick={() => navigate('/search')}
                            style={{ backgroundColor: '#2563eb', color: '#ffffff', padding: '0.6rem 1.25rem', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                        >
                            Browse All Postings
                        </button>
                    </div>

                    {listingsStatus === 'loading' ? (
                        <p style={{ color: '#64748b' }}>Loading safe spaces...</p>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                            {displayedListings.slice(0, 6).map((listing) => (
                                <div
                                    key={listing._id}
                                    style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1.25rem', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                                >
                                    <div>
                                        <span style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '0.2rem 0.5rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                            {listing.price === 0 ? 'Free Accommodation' : `$${listing.price}/mo`}
                                        </span>
                                        <h3 style={{ fontSize: '1.1rem', margin: '0.75rem 0 0.25rem 0' }}>{listing.title}</h3>
                                        <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>{listing.location}</p>
                                        <div style={{ margin: '1rem 0', fontSize: '0.85rem', color: '#334155' }}>
                                            <p style={{ margin: '0.25rem 0' }}>Max Stay: <strong>{listing.maxDuration || listing.sqft || 14} days</strong></p>
                                            <p style={{ margin: '0.25rem 0' }}>Space: <strong>{listing.spaceType || 'Spare Room'}</strong></p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRequestSupport(listing)}
                                        style={{ width: '100%', padding: '0.6rem', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}
                                    >
                                        Request Support
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Dashboard;