import { createSlice } from "@reduxjs/toolkit"

const initialState = {  // u ManuItem.jsx mozemo videti kakav je oblik "item"-a koji se dodaje u "cart"
    cart: [],
}

const cartSlice = createSlice({
    name: 'cart',
    initialState,
    reducers: {
        addItem(state, action) {
            // payload = newItem
            state.cart.push(action.payload)
        },
        deleteItem(state, action) {
            // payload = pizzaId
            state.cart = state.cart.filter(item => item.pizzaId !== action.payload)
        },
        clearCart(state) {
            state.cart = []
        },
        increaseItemQuantity(state, action) {
            // payload = pizzaId
            const item = state.cart.find(item => item.pizzaId === action.payload)
            item.quantity++
            item.totalPrice = item.quantity * item.unitPrice
        },
        decreaseItemQuantity(state, action) {
            // payload = pizzaId
            const item = state.cart.find(item => item.pizzaId === action.payload)
            item.quantity--
            item.totalPrice = item.quantity * item.unitPrice
            // Ogranicavamo da ne moze da ode ispod 1(cim je ispod 1 odmah ga brisemo iz cart-a):
            if (item.quantity === 0) cartSlice.caseReducers.deleteItem(state, action)  // pozivamo "deleteItem" iz reducer-a(14-ta linija koda) 
            
        },
    },
})

export const { addItem, deleteItem, clearCart, increaseItemQuantity, decreaseItemQuantity } = cartSlice.actions
export default cartSlice.reducer

// SELECTOR FUNKCIJE(kasnije ih koristimo u okviru useSelector-a):
// Selector function stavljamo ovde da bi kasnije opet mogli da je koristimo u raznim komponentama(da se kod ne bi ponavljao)
export const getTotalCartQuantity = (state) => state.cart.cart.reduce((sum, item) => sum + item.quantity, 0)
export const getTotalCartPrice = (state) => state.cart.cart.reduce((sum, item) => sum + item.totalPrice, 0)
// Ako hocemo bolju optimizaciju onda koristimo "reselect" biblioteku(317. lekcija 6:40)- Nismo to radili
export const getCart = state => state.cart.cart
// ovo ispod je isto kao da smo napisali ovako(f-ja koja vraca f-ju): 
// export const getCurrentQuantityById = (id) => { 
//     return (state) => {
//         const item = state.cart.cart.find(item => item.pizzaId === id)
//         return item ? item.quantity : 0
//     }
// }
export const getCurrentQuantityById = (id) => (state) => {
    const item = state.cart.cart.find(item => item.pizzaId === id)
    return item ? item.quantity : 0
}
