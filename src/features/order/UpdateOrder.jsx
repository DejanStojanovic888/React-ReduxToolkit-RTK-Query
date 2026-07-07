import { useFetcher } from "react-router-dom"
import Button from "../../ui/Button"
import { updateOrder } from "../../services/apiRestaurant"

function UpdateOrder({order}) {
    const fetcher = useFetcher()
    return (
        // <fetcher.Form> je deo objekta koji vrati useFetcher()
        // sluzi za Update/delete "in-place", bez napuštanja trenutne stranice(za razliku od <Form> koji menja URL(redirect-uje)
        // sada necemo fetcher.load nego cemo form element koji nam daje useFetcher() 
        // fetcher.Form nece navigirati dalje sa page, nego ce samo submitovati formu i revalidate the page
        <fetcher.Form method="PATCH" className="text-right">
            <Button type="primary">Make priority</Button>
        </fetcher.Form>
    )
}

export default UpdateOrder

export async function action({request, params}) {
    const data = {priority: true} // data that should be updated(ne saljemo ceo data nego samo ovaj deo)
    await updateOrder(params.orderId, data)
    return null; // we need to return something
}
