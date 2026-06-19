package com.eazybuy.identityservice.exception;

public class DuplicatePhoneNumberException extends RuntimeException {

    public DuplicatePhoneNumberException(String phoneNumber) {
        super("Phone number already registered: " + phoneNumber);
    }
}
