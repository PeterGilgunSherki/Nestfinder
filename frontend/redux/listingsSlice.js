import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = 'https://nestfinder-sxcw.onrender.com/api/listings';

export const fetchListings = createAsyncThunk(
    'listings/fetchListings',
    async (_, { rejectWithValue }) => {
        try {
            const response = await axios.get(API_URL);
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

export const createListing = createAsyncThunk(
    'listings/createListing',
    async ({ formData, token }, { rejectWithValue }) => {
        try {
            const response = await axios.post(API_URL, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

export const updateListing = createAsyncThunk(
    'listings/updateListing',
    async ({ id, formData, token }, { rejectWithValue }) => {
        try {
            const response = await axios.put(`${API_URL}/${id}`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

export const deleteListing = createAsyncThunk(
    'listings/deleteListing',
    async ({ id, token }, { rejectWithValue }) => {
        try {
            await axios.delete(`${API_URL}/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            return id;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || error.message);
        }
    }
);

const listingsSlice = createSlice({
    name: 'listings',
    initialState: {
        items: [],
        status: 'idle',
        mutationStatus: 'idle',
        error: null
    },
    reducers: {
        clearListingsError: (state) => {
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchListings.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(fetchListings.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.items = action.payload;
            })
            .addCase(fetchListings.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
            })
            .addCase(createListing.pending, (state) => {
                state.mutationStatus = 'loading';
                state.error = null;
            })
            .addCase(createListing.fulfilled, (state, action) => {
                state.mutationStatus = 'succeeded';
                state.items.unshift(action.payload);
            })
            .addCase(createListing.rejected, (state, action) => {
                state.mutationStatus = 'failed';
                state.error = action.payload;
            })
            .addCase(updateListing.pending, (state) => {
                state.mutationStatus = 'loading';
                state.error = null;
            })
            .addCase(updateListing.fulfilled, (state, action) => {
                state.mutationStatus = 'succeeded';
                const index = state.items.findIndex((item) => item._id === action.payload._id);
                if (index !== -1) {
                    state.items[index] = action.payload;
                }
            })
            .addCase(updateListing.rejected, (state, action) => {
                state.mutationStatus = 'failed';
                state.error = action.payload;
            })
            .addCase(deleteListing.fulfilled, (state, action) => {
                state.items = state.items.filter((item) => item._id !== action.payload);
            });
    }
});

export const { clearListingsError } = listingsSlice.actions;
export default listingsSlice.reducer;