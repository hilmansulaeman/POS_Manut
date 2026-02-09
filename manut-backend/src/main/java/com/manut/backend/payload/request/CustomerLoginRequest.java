package com.manut.backend.payload.request;

import lombok.Data;

@Data
public class CustomerLoginRequest {
    private String phone; // or email
    private String password;
}
