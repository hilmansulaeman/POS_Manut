package com.manut.backend.payload.response;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class JwtResponse {
    private String token;
    private Integer id;
    private String email;
    private String name;
    private String role;
    private Integer storeId;
}
