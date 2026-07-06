import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getAddress } from '../../services/apiGeocoding';

// "promisify-ovanje" callback-based API-ja. Jer je navigator.geolocation.getCurrentPosition() callback-based API, a mi zelimo da koristimo async/await sintaksu. 
// Zato pravimo PROMISE-based API iz njega. Da bi kasnije mogli da radimo "await getPosition()"
function getPosition() {
  return new Promise(function (resolve, reject) {
    navigator.geolocation.getCurrentPosition(resolve, reject);  // geolocation je browser API. Nije server state u klasicnom smislu.
  });
}

// Redux je po prirodi synchronous. Zato nama treba async thunk
// Thunk je middleware that sits between dispatch and reducer.
// createAsyncThunk produces 3 action types: pending, fulfilled, rejected. For state.
export const fetchAddress = createAsyncThunk( // nismo stavili da se zove getAdress jer po konvenciji takva imena(sa get...) dajemo SELECTOR funkcijama
  'user/fetchAddress',
  // async function will return PAYLOAD for the reducer later
  // this function needs to return a PROMISE. So async function is ideal for this.
  async function () {
    // 1) We get the user's geolocation position
    const positionObj = await getPosition();
    const position = {
      latitude: positionObj.coords.latitude,
      longitude: positionObj.coords.longitude,
    };

    // 2) Then we use a reverse geocoding API to get a description of the user's address, so we can display it the order form, so that the user can correct it if wrong
    const addressObj = await getAddress(position);
    const address = `${addressObj?.locality}, ${addressObj?.city} ${addressObj?.postcode}, ${addressObj?.countryName}`;

    // 3) Then we return an object with the data that we are interested in.
    // Payload of the FULFILLED state
    return { position, address };
  }
);

const initialState = {
  username: '',
  status: 'idle',
  position: {},
  address: '',
  error: '',
};

const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        updateName(state, action) {
            state.username = action.payload
        }
    },
    // odavde prosirujemo reducer sa async thunk-om.
    extraReducers: (builder) =>
      builder
        .addCase(fetchAddress.pending, (state, action) => {
          state.status = 'loading';
        })
        .addCase(fetchAddress.fulfilled, (state, action) => {  // action.payload je ono sto smo vratili iz async function u createAsyncThunk-u( { position, address } )
          state.position = action.payload.position;
          state.address = action.payload.address;
          state.status = 'idle';
        })
        .addCase(fetchAddress.rejected, (state, action) => {  // ovo se pokrece ako korisnik odbije da podeli svoju lokaciju 
          state.error = 'There was a problem getting your address. Make sure to fill this field!';
          state.status = 'error';
        }),
});

export const { updateName } = userSlice.actions

export default userSlice.reducer
    
// sve ovo koristimo u CreateOrder.jsx-u. U njoj imamo button "Get my position" koji poziva dispatch(fetchAddress()). 