package com.eazybuy.identityservice.exception;

public class InvalidRefreshTokenException extends RuntimeException {

    public InvalidRefreshTokenException() {
        super("Invalid or revoked refresh token");
    }
}
