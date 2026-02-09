package com.manut.backend.payload.request;

import lombok.Data;

@Data
public class CustomerRegisterRequest {
    private String name;
    private String phone;
    private String email;
    private String password;
}
