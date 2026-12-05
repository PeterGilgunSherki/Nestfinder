import React from 'react';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=500&q=80';

const ListingCard = React.memo(({ listing, onAction, actionLabel }) => {
    const maxStay = listing.maxDuration || listing.sqft || 14;
    const isFree = listing.price === 0 || listing.price === '0';

    return (
        <div className="listing-card">
            <div
                className="listing-img"
                style={{ backgroundImage: `url(${listing.image || FALLBACK_IMAGE})` }}
            >
                <span className="tag">{isFree ? 'Free / Emergency' : 'Verified Host'}</span>
            </div>
            <div className="listing-content">
                <div className="price">
                    {isFree ? 'No Cost' : `$${Number(listing.price || 0).toLocaleString()}/mo`}
                </div>
                <h3 className="listing-title">{listing.title}</h3>
                <div className="location">
                    <i className="fa-solid fa-location-dot"></i> {listing.location}
                </div>
                <div className="details">
                    <span>
                        <i className="fa-solid fa-bed"></i> {listing.beds} Bed(s)
                    </span>
                    <span>
                        <i className="fa-solid fa-bath"></i> {listing.baths} Bath
                    </span>
                    <span>
                        <i className="fa-solid fa-calendar-day"></i> {maxStay} Days Max
                    </span>
                </div>
                {onAction && actionLabel && (
                    <button
                        type="button"
                        onClick={() => onAction(listing)}
                        style={{
                            width: '100%',
                            padding: '0.65rem',
                            marginTop: '0.85rem',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: '600',
                            cursor: 'pointer'
                        }}
                    >
                        {actionLabel}
                    </button>
                )}
            </div>
        </div>
    );
});

export default ListingCard;