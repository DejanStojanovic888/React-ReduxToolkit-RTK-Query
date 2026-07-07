import { useState } from 'react';
import { Form, redirect, useActionData, useNavigation } from 'react-router-dom';
import { createOrder } from '../../services/apiRestaurant';
import Button from '../../ui/Button';
import { useDispatch, useSelector } from 'react-redux';
import { clearCart, getCart, getTotalCartPrice } from '../cart/cartSlice';
import EmptyCart from '../cart/EmptyCart';
import store from '../../store';
import { formatCurrency } from '../../utils/helpers';
import { fetchAddress } from '../user/userSlice';

// https://uibakery.io/regex-library/phone-number
const isValidPhone = (str) =>
  /^\+?\d{1,4}?[-.\s]?\(?\d{1,3}?\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}$/.test(
    str
  );

function CreateOrder() {
  const [withPriority, setWithPriority] = useState(false);
  const {username, status: adressStatus, position, address, error: errorAdress} = useSelector((state) => state.user);
  const isLoadingAdress = adressStatus === 'loading';
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const formErrors = useActionData();
  const cart = useSelector(getCart);
  const totalCartPrice = useSelector(getTotalCartPrice);
  const priorityPrice = withPriority ? totalCartPrice * 0.2 : 0;
  const totalPrice = totalCartPrice + priorityPrice;
  const dispatch = useDispatch();

  if (!cart.length) return <EmptyCart />;

  return (
    <div className="px-4 py-6">
      <h2 className="mb-8 text-xl font-semibold">Ready to order? Let's go!</h2>

      {/* <Form method="POST" action="/order/new"> */}
      <Form method="POST">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="sm:basis-40">First Name</label>
          {/* defaultValue={username} */}
          <input className="input grow" type="text" name="customer" defaultValue={username} required />
        </div>

        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="sm:basis-40">Phone number</label>
          <div className="grow">
            <input className="input w-full" type="tel" name="phone" required />
            {formErrors?.phone && (
              <p className="mt-2 rounded-md bg-red-100 p-2 text-xs text-red-700">
                {formErrors.phone}
              </p>
            )}
          </div>
        </div>

        <div className="relative mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="sm:basis-40">Address</label>
          <div className="grow">
            <input
              className="input w-full"
              type="text"
              name="address"
              disabled={isLoadingAdress}
              defaultValue={address}
              required
            />
            {adressStatus === 'error' && (
              <p className="mt-2 rounded-md bg-red-100 p-2 text-xs text-red-700">
                {errorAdress}
              </p>
            )}
          </div>
          {!position.latitude && !position.longitude && (
            <span className="absolute right-[3px] top-[3px] z-50 sm:right-[5px] sm:top-[4.5px]">
              {/* ovo je button inside a form. Zato moramo da uradimo e.preventDefault() */}
              {/* da ne bi trigerovali formu */}
              <Button disabled={isLoadingAdress} type="small" onClick={(e) => {
                e.preventDefault();
                dispatch(fetchAddress());
              }}>
                Get my position
              </Button>
            </span>
          )}

        </div>

        <div className="mb-12 flex items-center gap-5">
          <input
            className="h-6 w-6 accent-yellow-400 focus:outline-none focus:ring focus:ring-yellow-400 focus:ring-offset-2"
            type="checkbox"
            name="priority"
            id="priority"
            value={withPriority}
            onChange={(e) => setWithPriority(e.target.checked)}
          />
          <label htmlFor="priority" className="font-medium">
            Want to yo give your order priority?
          </label>
        </div>

        <div>
          {/* saljemo skrivene podatke u formi */}
          <input type="hidden" name="cart" value={JSON.stringify(cart)} />
          {/* <input type="hidden" name="position" value={JSON.stringify(position)} /> */}
          <input type="hidden" name="position" value={position.longitude && position.latitude ? `${position.latitude},${position.longitude}` : ''} />
          <Button disabled={isSubmitting || isLoadingAdress} type="primary">
            {isSubmitting ? 'Placing order....' : `Order now for ${formatCurrency(totalPrice)} $`}
          </Button>
        </div>
      </Form>
    </div>
  );
}

//svaka ruta u App.jsx može imati action — funkciju koja se poziva automatski kad se sa te rute submituje forma
export async function action({ request }) {
//   Ovo nije obični HTML <form> — to je Form komponenta iz react-router-dom. Razlika je ključna:
// Obični HTML form bi napravio full page reload kad submituješ
// React Router <Form> presreće submit, sprečava reload, i automatski pokupi sve name atribute input polja, upakuje ih u FormData, i pozove action funkciju te rute — sve to bez ijedne linije koda za to sa tvoje strane
// Zato svako polje u formi ima name atribut (name="customer", name="phone", name="address", itd.) — to su ključevi koje će action funkcija moći da pročita.
  const formData = await request.formData();
  const data = Object.fromEntries(formData);

//   data = {
//   customer: "Marko",
//   phone: "0611234567",
//   address: "Belgrade, 11000, Serbia",
//   priority: "false",           // STRING "false", ne boolean false!
//   cart: '[{"pizzaId":1,...}]', // STRING (JSON.stringify-ovan niz), ne pravi niz!
//   position: "44.123,20.456",
// }
  const order = {  //  Zasto smo ovako kreirali ovaj objekat(objasnjenje je iznad)
    ...data,
    cart: JSON.parse(data.cart),
    priority: data.priority === 'true',
  };

  const errors = {};
  if (!isValidPhone(order.phone))
    errors.phone =
      'Please give us your correct phone number. We might need it to contact you.';

  if (Object.keys(errors).length > 0) return errors;

  // If everything is okay, create new order and redirect
  const newOrder = await createOrder(order);

  // useDispatch() hook je available samo unutar regularnih komponenti. 
  // Ne moze u regularnoj funkciji da se koristi useDispatch(). Kao sto je ova.
  // Zato cemo importovati store i dispatchovati direktno ovde, izvan React komponente.
  // Ovako je lose raditi jer se deaktiviraju PERFORMANSE OPTIMIZATIONS of Redux for this page
  // Do NOT overuse this approach. Use it only when you have no other option.
  store.dispatch(clearCart());
  return redirect(`/order/${newOrder.id}`);
}

export default CreateOrder;
