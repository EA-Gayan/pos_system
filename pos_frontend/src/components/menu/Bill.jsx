import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { getTotalPrice, removeAllItems } from "../../redux/slices/cartSlice";
import { useMutation } from "@tanstack/react-query";
import { addOrder, updateTable } from "../../https";
import { enqueueSnackbar } from "notistack";
import { removeCustomer } from "../../redux/slices/customerSlice";
import Invoice from "../invoice/invoice";
import { OrderTypes } from "../../enum/orderTypes";
import useOrderRequestId from "../../hooks/useOrderRequestId";

const Bill = () => {
  const cartData = useSelector((state) => state.cart);
  const total = useSelector(getTotalPrice);
  const taxRate = 0;
  const tax = total * taxRate;
  const grandTotal = total + tax;

  const customerData = useSelector((state) => state.customer);
  const dispatch = useDispatch();
  const [showInvoice, setShowInvoice] = React.useState(false);
  const [orderInfo, setOrderInfo] = React.useState(null);

  // Same cart → same id, so the server never creates the same order twice
  const getOrderRequestId = useOrderRequestId(cartData);
  // Blocks a second tap that lands before React re-renders the disabled button
  const isSubmittingRef = React.useRef(false);
  // Which button started the order, so only that one shows "Placing..." / "Printing..."
  const [pendingAction, setPendingAction] = React.useState(null);

  const orderMutation = useMutation({
    mutationFn: (reqData) => addOrder(reqData),
    onSuccess: (resData) => {
      const { data } = resData.data;
      setOrderInfo(data);

      // Update table status
      const tableData = {
        status: "Booked",
        orderId: data._id,
        tableId: data.table,
      };
      if (tableData.tableId != null) {
        tableUpdateMutation.mutate(tableData);
      }

      enqueueSnackbar("Order Placed!", {
        variant: "success",
      });
    },
    onError: (error) => {
      enqueueSnackbar("Failed to place order", {
        variant: "error",
      });
      console.error("Order placement error:", error);
    },
  });

  const tableUpdateMutation = useMutation({
    mutationFn: (reqData) => updateTable(reqData),
    onSuccess: () => {
      dispatch(removeCustomer());
      dispatch(removeAllItems());
    },
    onError: (error) => {
      enqueueSnackbar("Table update failed", {
        variant: "error",
      });
      console.error("Table update error:", error);
    },
  });

  const buildOrderPayload = () => {
    const selectedSession = parseInt(localStorage.getItem("selectedStatus"), 10);
    return {
      clientRequestId: getOrderRequestId(),
      customerDetails: {
        name: customerData.customerName,
        phone: customerData.customerPhone,
        guests: customerData.guests,
      },
      orderStatus: OrderTypes.COMPLETE,
      bills: {
        total: total,
        tax: tax,
        totalPayable: grandTotal,
      },
      items: cartData,
      table: customerData.table?.tableId || customerData.table,
      paymentMethod: "Cash",
      ...([1, 2, 3].includes(selectedSession) ? { mealSession: selectedSession } : {}),
    };
  };

  const handlePlaceOrder = async () => {
    if (isSubmittingRef.current) return;
    if (!cartData.length) {
      enqueueSnackbar(
        "Cart is empty. Please add items before placing an order.",
        {
          variant: "warning",
        }
      );
      return;
    }

    const orderData = buildOrderPayload();

    isSubmittingRef.current = true;
    setPendingAction("place");
    try {
      // Wait for the order mutation to complete
      await orderMutation.mutateAsync(orderData);

      // After successful order creation, show invoice
      setShowInvoice(true);
    } catch (error) {
      console.error("Order creation failed:", error);
    } finally {
      isSubmittingRef.current = false;
      setPendingAction(null);
    }
  };

  const handlePrintReceipt = async () => {
    if (isSubmittingRef.current) return;
    if (!cartData.length) {
      enqueueSnackbar(
        "Cart is empty. Please add items before placing an order.",
        {
          variant: "warning",
        }
      );
      return;
    }

    const orderData = buildOrderPayload();

    isSubmittingRef.current = true;
    setPendingAction("print");
    try {
      // Wait for the order mutation to complete
      const response = await orderMutation.mutateAsync(orderData);
      const { data } = response.data;

      // Clean up cart and customer data immediately
      dispatch(removeAllItems());

      // Show success message right away
      enqueueSnackbar("Order placed successfully!", { variant: "success" });

      // Send to print in the background (non-blocking)
      fetch("http://localhost:3001/print", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderInfo: data }),
      })
        .then((res) => res.json())
        .then((result) => {
          if (result.success) {
            enqueueSnackbar("Receipt printed!", { variant: "success" });
          } else {
            enqueueSnackbar("Print failed: " + (result.error || "Unknown error"), {
              variant: "warning",
            });
          }
        })
        .catch((error) => {
          console.error("Print error:", error);
          enqueueSnackbar("Print server unavailable", {
            variant: "warning",
          });
        });
    } catch (error) {
      console.error("Order creation error:", error);
      enqueueSnackbar("Failed to create order", {
        variant: "error",
      });
    } finally {
      isSubmittingRef.current = false;
      setPendingAction(null);
    }
  };

  // TanStack Query v5 mutations expose isPending (isLoading no longer exists)
  const isPlacingOrder = orderMutation.isPending;

  return (
    <>
      {/* Bill Section (Sticky at Bottom) */}
      <div className="py-3 bg-app relative">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-fg-muted font-medium">
              Items({cartData.length})
            </p>
            <h1 className="text-fg text-md font-bold">Rs {total}</h1>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-fg-muted font-medium">Total</p>
            <h1 className="text-fg text-md font-bold">
              Rs {grandTotal}
            </h1>
          </div>
        </div>

        <button
          className={`
    bg-[#f6b100] py-3 w-full rounded-lg
    text-[#1f1f1f] text-sm sm:text-lg font-semibold mt-4
    transition-all duration-150 cursor-pointer
    hover:bg-[#e5a400]
    active:bg-[#d99a00]
    active:scale-95
    ${isPlacingOrder
              ? "opacity-50 cursor-not-allowed active:scale-100 hover:bg-[#f6b100]"
              : ""
            }
  `}
          onClick={handlePrintReceipt}
          disabled={isPlacingOrder}
        >
          {pendingAction === "print" ? "Printing..." : "Print Order"}
        </button>
        <button
          className={`
    bg-[#f6b100] py-3 w-full rounded-lg
    text-[#1f1f1f] text-sm sm:text-lg font-semibold mt-4
    transition-all duration-150 cursor-pointer
    hover:bg-[#e5a400]
    active:bg-[#d99a00]
    active:scale-95
    ${isPlacingOrder
              ? "opacity-50 cursor-not-allowed active:scale-100 hover:bg-[#f6b100]"
              : ""
            }
  `}
          onClick={handlePlaceOrder}
          disabled={isPlacingOrder}
        >
          {pendingAction === "place" ? "Placing..." : "Place Order"}
        </button>
      </div>

      {showInvoice && (
        <Invoice orderInfo={orderInfo} setShowInvoice={setShowInvoice} />
      )}
    </>
  );
};

export default Bill;
