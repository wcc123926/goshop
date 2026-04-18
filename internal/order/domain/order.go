package domain

import (
	"goshop/pkg/paging"
)

type Order struct {
	ID             string       `json:"id"`
	Code           string       `json:"code"`
	Lines          []*OrderLine `json:"lines"`
	TotalPrice     float64      `json:"total_price"`
	DiscountAmount float64      `json:"discount_amount"`
	FinalPrice     float64      `json:"final_price"`
	CouponCode     string       `json:"coupon_code,omitempty"`
	Status         string       `json:"status"`
	PaymentStatus  string       `json:"payment_status"`
	ShippingStatus string       `json:"shipping_status"`
}

type OrderLine struct {
	Product  Product `json:"product,omitempty"`
	Quantity uint    `json:"quantity"`
	Price    float64 `json:"price"`
}

type PlaceOrderReq struct {
	UserID     string              `json:"user_id" validate:"required"`
	CouponCode string              `json:"coupon_code,omitempty"`
	Lines      []PlaceOrderLineReq `json:"lines,omitempty" validate:"required,gt=0,lte=5,dive"`
}

type PlaceOrderLineReq struct {
	ProductID string `json:"product_id,omitempty" validate:"required"`
	Quantity  uint   `json:"quantity,omitempty" validate:"required"`
}

type ListOrderReq struct {
	UserID    string `json:"-"`
	Code      string `json:"code,omitempty" form:"code"`
	Status    string `json:"status,omitempty" form:"status"`
	Page      int64  `json:"-" form:"page"`
	Limit     int64  `json:"-" form:"limit"`
	OrderBy   string `json:"-" form:"order_by"`
	OrderDesc bool   `json:"-" form:"order_desc"`
}

type ListAdminOrderReq struct {
	Code           string `json:"code,omitempty" form:"code"`
	Status         string `json:"status,omitempty" form:"status"`
	PaymentStatus  string `json:"payment_status,omitempty" form:"payment_status"`
	ShippingStatus string `json:"shipping_status,omitempty" form:"shipping_status"`
	Page           int64  `json:"-" form:"page"`
	Limit          int64  `json:"-" form:"limit"`
	OrderBy        string `json:"-" form:"order_by"`
	OrderDesc      bool   `json:"-" form:"order_desc"`
}

type BatchUpdateOrderStatusReq struct {
	OrderIDs       []string `json:"order_ids" validate:"required,min=1"`
	Status         *string  `json:"status,omitempty"`
	PaymentStatus  *string  `json:"payment_status,omitempty"`
	ShippingStatus *string  `json:"shipping_status,omitempty"`
}

type BatchUpdateOrderStatusRes struct {
	Updated   int      `json:"updated"`
	Failed    int      `json:"failed"`
	FailedIDs []string `json:"failed_ids,omitempty"`
}

type ListOrderRes struct {
	Orders     []*Order           `json:"orders,omitempty"`
	Pagination *paging.Pagination `json:"pagination,omitempty"`
}
